---
title: Linux内核基础
published: 2026-11-29
description: 听说长城杯固定考一道内核pwn,一气之下,周末怒学了2天内核入门基础,主要是自己的一些总结,可能有些
tags: [PWN,内核]
category: 内核研究
draft: false
---

## Linux内核基础

### 用户态进入内核态

会通过**swapgs**指令将下面2个寄存器的值进行交换

`IA32_GS_BASE`（当前 CPU 正在使用的 `gs` 段基址）

`IA32_KERNEL_GS_BASE`（操作系统预先存放在后台的内核态的 `gs` 基址）

随后需要把rsp从用户态移到内核态,在老版本内核中是这样的

```
movq %rsp, PER_CPU_VAR(rsp_scratch)
movq PER_CPU_VAR(cpu_current_top_of_stack), %rsp  #movq指令是把前面赋值给后面
```

这里的 `PER_CPU_VAR` 是一个宏，在这里可以近似理解为通过 GS 段基址,以参数为偏移访问 Per-CPU 变量

`rsp_scratch`和`cpu_current_top_of_stack`不是定值,和内核版本有关

然后就是在内核rsp处直接开始push,在内核栈上构造一个 `struct pt_regs` 结构体,保存着先前用户态的所有寄存器信息

### 退出内核态回到用户态时

1. 通过 `swapgs` 恢复 GS 值。
2. 通过 `sysretq` 或者 `iretq` 恢复到用户控件继续执行。如果使用 `iretq` 还需要给出用户空间的一些信息（CS, eflags/rflags, esp/rsp 等）。

### 进程权限

Linux内核使用结构体 `task_struct` 表示一个进程，其中包含进程调度、内存管理、文件管理、权限管理等相关信息，该结构体定义于内核源码 `include/linux/sched.h` 中,`task_struct`中的 `cred`结构体用以管理一个进程的所有权限。

实际上内核不止只有root和user这2种权限,真实的权限管理中,将 root 权限拆分成多个独立小权限(Capability)。定义位于内核源码`include/uapi/linux/capability.h`中,目前最新的版本已经分出了41个小权限,提权出的root权限默认拥有全部权限。

下面的`cap_effective`表示当前进程生效的权限信息。`kernel_cap_t`这个类型有128个bit,本质是一个位图(即每一个bit位代表一种Capability,01状况决定是否持有权限),在capability.h中记录了每一个Capability对应的位置

```
struct cred {
	atomic_long_t	usage;
	kuid_t		uid;		/* real UID of the task */
	kgid_t		gid;		/* real GID of the task */
	kuid_t		suid;		/* saved UID of the task */
	kgid_t		sgid;		/* saved GID of the task */
	kuid_t		euid;		/* effective UID of the task */
	kgid_t		egid;		/* effective GID of the task */
	kuid_t		fsuid;		/* UID for VFS ops */
	kgid_t		fsgid;		/* GID for VFS ops */
	unsigned	securebits;	/* SUID-less security management */
	kernel_cap_t	cap_inheritable; /* caps our children can inherit */
	kernel_cap_t	cap_permitted;	/* caps we're permitted */
	kernel_cap_t	cap_effective;	/* caps we can actually use */
	kernel_cap_t	cap_bset;	/* capability bounding set */
	kernel_cap_t	cap_ambient;	/* Ambient capability set */
#ifdef CONFIG_KEYS
	unsigned char	jit_keyring;	/* default keyring to attach requested
					 * keys to */
	struct key	*session_keyring; /* keyring inherited over fork */
	struct key	*process_keyring; /* keyring private to this process */
	struct key	*thread_keyring; /* keyring private to this thread */
	struct key	*request_key_auth; /* assumed request_key authority */
#endif
#ifdef CONFIG_SECURITY
	void		*security;	/* LSM security */
#endif
	struct user_struct *user;	/* real user ID subscription */
	struct user_namespace *user_ns; /* user_ns the caps and keyrings are relative to. */
	struct ucounts *ucounts;
	struct group_info *group_info;	/* supplementary groups for euid/fsgid */
	/* RCU deletion */
	union {
		int non_rcu;			/* Can we skip RCU deletion? */
		struct rcu_head	rcu;		/* RCU deletion hook */
	};
} __randomize_layout;
```

**常用的2个权限修改函数**

- `struct cred* prepare_kernel_cred(struct task_struct* daemon)`：该函数用以拷贝一个进程的 cred 结构体，并返回一个新的 cred 结构体，需要注意的是 daemon 参数应为有效的进程描述符地址。
- `int commit_creds(struct cred *new)`：该函数用以将一个新的 cred 结构体应用到进程。

比如`commit_creds(prepare_kernel_cred(0))`即可将进程权限直接提高到root,接下来安全回到用户态执行getshell即可拿到root shell

root shell本身还是运行在ring3的用户态,但是root权限的进程可以通过合法的内核接口，请求内核在 Ring 0 完成大量特权操作



### 内核保护机制 

#### KASLR

KASLR 即`内核空间地址随机化`（kernel address space layout randomize），与用户态程序的 ASLR 相类似——在内核镜像从物理内存映射到实际的虚拟地址空间时加上一个固定的基地址，但是内核内部的相对偏移其实还是不变的。

#### STACK PROTECTOR 

类似于用户态程序的 canary，通常又被称作是 stack cookie，用以检测**是否发生内核堆栈溢出**，若是发生内核堆栈溢出则会产生 kernel panic。内核中的 canary 的值通常取自 gs 段寄存器某个固定偏移处的值。

#### SMEP/SMAP

在最初的内核和操作系统,只对页表有一个权限位保护,只禁止用户态通过页表访问和执行内核态的代码,但是内核态有权限直接执行用户态的代码,为了阻止ret2usr直接提权,引入了SMEP/SMAP

SMEP/SMAP 这两种保护用以阻止**内核空间直接执行 / 访问用户空间的数据**由 `CR4` 寄存器第 **20/21** 位控制

即当SMEP开启时,如果当前特权级是 Ring 0，但目标代码所在页的页表属性标记为“用户页（User）”，CPU 会直接拒绝执行并抛出异常

**绕过思路**：

- 改用 **kROP（内核态 ROP）**，全部利用内核自带的 gadgets 完成 `commit_creds(prepare_kernel_cred(0))`；或者在老版本内核中通过 ROP 修改 `CR4` 寄存器关闭 SMEP 位,然后在进行ret2usr（新内核有 `CR4` pinning 保护，改不动）。

#### KPTI

只通过SMEP/SMAP保护一直持续到2018年一个史诗级别的 CPU 硬件漏洞：**Meltdown**

这个漏洞利用了用户态和内核态共用一个页表这个机制,虽然不允许互相访问,但是页表仍然完整存在于内存中,**Meltdown** 漏洞利用 CPU 乱序执行，让用户态绕过权限检查“偷看”到了映射在页表里的内核数据,并通过缓存侧信道将信息传递出来。

于是引入了KPTI `内核页表隔离`（Kernel page-table isolation) , 内核空间与用户空间分别使用两组不同的页表集，进出内核时通过修改 `CR3` 切换页表。这对于内核的内存管理产生了根本性的变化。

对于用户空间的页表,直接剥离了大部分的内核虚拟空间到物理空间的映射信息,使得用户空间完全不知道内核空间的代码在哪里,只保留了极小一块**用于处理系统调用/中断的内核入口代码**（Trampoline，跳板区域)。

而内核空间的页表,仍保留了用户空间的全部映射信息,但是继承了SMEP的优点,内核空间的页表中用户态内存页全都标记为了 **NX（不可执行）**。但是若没有开启SMAP,且用户态一些内存页有rw权限,则内核态可以直接修改用户态代码

这也要求内核提权后,想要安全回到用户态执行`get_shell`就必须把`CR3`修改回用户态的页表,否则访问用户态代码页时权限/映射就会出错，随后在用户态立刻触发 **Segmentation Fault (SIGSEGV)**。

**绕过思路**：

- **KPTI Trampoline（标准做法）**：不自己拼 `swapgs; iretq`，而是直接跳到内核自带的退出蹦床函数`swapgs_restore_regs_and_return_to_usermode` 中（跳过前面 `pop` 寄存器的部分），让内核自己完成 **切换 `CR3` -> `swapgs` -> `iretq`** 的全套流程。
- **Signal Handler**：因为此时已经回到用户态且提权已经成功，若提前在用户态用 `signal(SIGSEGV, get_shell)` 捕获这个段错误。触发 SIGSEGV 后，内核异常处理流程会顺带把页表切回正常的用户态页表，然后安全执行你的 `get_shell`。

#### KADR

KADR并不是官方名称,主要流行于海外社区相关教程中,这个保护主要考虑到内核日志中可能会有一些地址信息或者敏感信息,所以需要对这些日志进行权限设置

KADR并不是一个底层硬件或内存架构级的安全机制,属于系统运行的可选参数,参数配置在`/proc/sys/kernel`下,主要有2个参数`kptr_restrict`和`dmesg_restrict`

**dmesg_restrict**

- dmesg 是 Linux 中用于读取和控制内核环形缓冲区（kernel ring buffer）的命令，可查看系统启动信息、硬件检测、驱动加载、错误日志等关键内核事件。

- 该选项用于控制是否可以使用 `dmesg` 来查看内核日志。
- 当 `dmesg_restrict` 为 0 时，没有任何限制；
- 当 `dmesg_restrict` 为 1 时，只有具有 `CAP_SYSLOG`(第34个Capability) 权限的用户才可以通过 `dmesg` 命令来查看内核日志。

**kptr_restrict**

- 该配置用来限制一些日志中的内核指针的显示
- `kptr_restrict`如果值为0，则显示地址没有任何限制。任何用户都能直接看到内核指针的真实地址
- `kptr_restrict`如果值为1，则只有具备`CAP_SYSLOG`权限的用户才会显示真实地址,普通用户查看指针会被隐藏为0
- `kptr_restrict`如果值为2，则即使用户具有root权限，内核地址也会被隐藏为0。

```
在大多数发行版本的启动脚本 init 里,默认都会启用这两个参数
echo 1 > /proc/sys/kernel/kptr_restrict
echo 1 > /proc/sys/kernel/dmesg_restrict
```

若没有开启`kptr_restrict`，允许普通用户直接读取 `/proc/kallsyms`（记录了内核所有函数和变量的精确地址）或查看 `dmesg`（内核通过 `printk` 打印的日志，里面常带指针地址），那攻击者敲一行命令就能拿到真实地址，KASLR 也就形同虚设了。因此首先检查此设置可能会使漏洞利用更容易。(类似于用户态的泄露libc函数地址反推基地址)
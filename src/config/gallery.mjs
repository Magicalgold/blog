const alpha = id => 'https://wall.alphacoders.com/big.php?i=' + id;
const wall = id => 'https://wallhaven.cc/w/' + id;
export const films = [
  { name: '你的名字。', year: 2016, art: '/sky/pack/737400.webp', thumb: '/sky/thumbs/737400.webp', url: alpha(737400), alt: '黄昏云海上，彗星划过两人的头顶', artist: 'Masabodo' },
  { name: '天气之子', year: 2019, art: '/sky/pack/1066910.webp', thumb: '/sky/thumbs/1066910.webp', url: alpha(1066910), alt: '天台鸟居上方，少女在积雨云间伸出手', artist: 'hyPnOtICDo0g' },
  { name: '言叶之庭', year: 2013, art: '/sky/pack/wqe86p.webp', thumb: '/sky/thumbs/wqe86p.webp', url: wall('wqe86p'), alt: '雨中的新绿枫叶垂到池塘上方' },
  { name: '秒速五厘米', year: 2007, art: '/sky/pack/1028032.webp', thumb: '/sky/thumbs/1028032.webp', url: alpha(1028032), alt: '夜色里，少年停在亮灯的电话亭旁' },
  { name: '追逐繁星的孩子', year: 2011, art: '/sky/pack/1121661.webp', thumb: '/sky/thumbs/1121661.webp', url: alpha(1121661), alt: '晚霞间掠过一只飞鸟' },
  { name: '云之彼端，约定的地方', year: 2004, art: '/sky/pack/1022070.webp', thumb: '/sky/thumbs/1022070.webp', url: alpha(1022070), alt: '少女背后，远塔直入落日余晖' },
  { name: '铃芽之旅', year: 2022, art: '/sky/pack/1311994.webp', thumb: '/sky/thumbs/1311994.webp', url: alpha(1311994), alt: '长满绿植的废墟里，白门立在水中' },
  { name: '你的名字。', year: 2016, art: '/sky/pack/1244598.webp', thumb: '/sky/thumbs/1244598.webp', url: alpha(1244598), alt: '天台上，少年望着彗星穿过东京夜空', artist: 'Makoto Shinkai', night: true }
];
export const cards = [
  ['/sky/pack/vm5r75.webp', '《你的名字。》在东京的阶梯上相遇', wall('vm5r75')],
  ['/sky/pack/oxkdd9.webp', '《天气之子》穿过指缝的阳光', wall('oxkdd9')],
  ['/sky/pack/1ppyk9.webp', '《铃芽之旅》花田与门', wall('1ppyk9')],
  ['/sky/pack/e781gr.webp', '《你的名字。》海面上空的彗星', wall('e781gr')],
  ['/sky/pack/8x16mo.webp', '雨中的东京天际线', wall('8x16mo')]
];

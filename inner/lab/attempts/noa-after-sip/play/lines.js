/* A small story tree. It runs on the device and has no access to a network or storage. */
'use strict';
function WindowLines(){
 const trail={};
 const names=['樱桃','青柠','香橙'];
 const taste=()=>names[trail.flavor]+'汽水';
 const memory=()=>trail.date==='walk'?'那段沿河的路':trail.date==='book'?'那间小书店':trail.date==='film'?'那场电影':'窗边这张小桌';
 const invite=()=>trail.date==='walk'?'这周六傍晚有空吗？想约你沿河走一小段。':trail.date==='book'?'新开了家书店。周末要不要一起去，各挑一本给对方？':trail.date==='film'?'上次聊的那部电影上映了，要不要一起去看？':'周末想找个安静的地方坐坐。要一起喝杯汽水吗？';
 const nod=(text,pose,options)=>({text,pose,options});
 const set=(k,v,x)=>{trail[k]=v;return x};
 const scene={
  start:()=>nod('给你留了窗边的位置。今晚，想先聊点什么？','warm',['day','owner','drink']),
  day:()=>nod('对了，今天过得怎么样？','curious',['good','tired','stay']),
  good:()=>set('mood','happy',nod('看你笑起来了。我猜，这件好事你一路上都想找人说吧？','happy',['share','small','celebrate'])),
  share:()=>nod('换成是我，会先把手机放到一边。最喜欢听人从「你猜怎么着」开始讲。','warm',['same','firstDate','celebrate']),
  small:()=>nod('那就从一件小事开始。刚才灯亮起来的时候，你杯子里的冰块也跟着亮了一下。','happy',['notice','enough','celebrate']),
  notice:()=>nod('被你发现了。其实刚才我一直在等，看你什么时候也会注意到。','shy',['same','walk','drink']),
  same:()=>set('care','listen',nod('那我记下了。你分享好消息的时候，先陪你高兴，别急着讲道理。','soft',['owner','care','drink'])),
  tired:()=>set('mood','tired',nod('那今天先不用把事情讲清楚。你想让我听一会儿，还是陪你看看雪？','soft',['listen','stay','light'])),
  listen:()=>set('care','listen',nod('好。我把杯子放在这儿，慢慢说。是有件事卡住了，还是累了一整天？','soft',['stuck','long','quiet'])),
  stuck:()=>nod('最难熬的有时候就是那几分钟，一直在想刚才还能怎么说。此刻想听建议吗？','thought',['advice','noAdvice','drink']),
  advice:()=>nod('明天再做决定也来得及。今晚试着只写下一句「我真正想让对方听见的是……」。','soft',['boundary','stay','enough']),
  noAdvice:()=>set('care','listen',nod('好，今天不出主意。你停下来的时候，我也不会追问下一句。','soft',['quiet','light','drink'])),
  long:()=>nod('回到家才发现，连挑一部电影都觉得费劲。那今晚，把挑话题这件事交给我好吗？','soft',['light','keep','quiet']),
  light:()=>nod('如果雪一直下到明早，你最想看见什么？我会选第一串小猫脚印。','happy',['prints','foot','hot']),
  prints:()=>nod('你也选小猫？要是脚印在墙边突然不见，我们就一起抬头找。','happy',['walk','care','drink']),
  foot:()=>nod('两排脚印，中间偶尔挤到一起。看来有人走路时喜欢转过头看对方呀。','shy',['walk','care','drink']),
  hot:()=>nod('一扇起雾的窗，和一杯冒热气的东西。那我先给你在窗上画颗星星。','warm',['star','book','drink']),
  stay:()=>set('care','quiet',nod('好。我们先不找话题，等窗外下一片雪飘到灯下。','soft',['quiet','firstDate','drink'])),
  quiet:()=>nod('……','hush',['back','moreQuiet','drink']),
  moreQuiet:()=>nod('我在。等你想说话的时候，再叫我一声就好。','hush',['back','owner','leave']),
  back:()=>nod('嗯，我听见了。刚才那阵安静，对你来说舒服吗？','warm',['easy','busy','firstDate']),
  easy:()=>set('care','quiet',nod('两个人待在一起，各自做自己的事，抬头时对方还在。我也喜欢这样的片刻。','soft',['book','owner','enough'])),
  busy:()=>nod('那下次就带一副纸牌。手上有事做，说话会容易一点。你更喜欢哪一种见面方式？','curious',['walk','book','film']),
  owner:()=>nod('我能带你从站长公开的作品开始认识站长。也可以替你想一句，见面时问他的话。','curious',['works','weekend','ask']),
  works:()=>nod('这扇下雪的窗就是一件作品。你还能在站长的项目实验室里找到动画和小游戏。','happy',['detail','hobby','ask']),
  detail:()=>nod('我最喜欢碰杯之后那一小段停顿。对方已经把杯子放下了，你的手还在半空。试一次？','happy',['drink','hobby','firstDate']),
  hobby:()=>nod('要聊作品，我会问「哪一个小细节，你改了很久，最后只有自己发现？」','curious',['ask','create','firstDate']),
  create:()=>nod('那你也带一件自己做过的小东西吧。可以是一张照片，或者一顿很漂亮的晚饭。','warm',['share','firstDate','drink']),
  weekend:()=>nod('站长的周末安排，我这里没有确切记录。换你来约一个下午，你会选哪里？','curious',['walk','book','film']),
  ask:()=>nod('想问站长的事，可以选一张话题卡改一改。切到 AI 对话后，等你点发送我才会去问。','warm',['askCard','firstDate','care']),
  firstDate:()=>nod('想象一下，第一次见面只有一个小时。你想和对方怎么度过？','curious',['walk','book','film']),
  walk:()=>set('date','walk',nod('河边有两条路。一条亮着一长串小灯，另一条能听见脚下的雪声。走哪边？','curious',['lights','snow','invite'])),
  lights:()=>set('detail','lights',nod('那走有灯的那边。等走到最后一盏灯，就问对方要不要再多走一小段。','warm',['closer','invite','slow'])),
  snow:()=>set('detail','snow',nod('我会把步子放慢一点。走得一样快的时候，连踩雪的声音都合上了。','soft',['slow','invite','closer'])),
  book:()=>set('date','book',nod('我想跟你玩个小游戏。分开十分钟，回来时，给对方选一本书。你会挑哪种？','happy',['poem','story','invite'])),
  poem:()=>set('detail','poem',nod('那我会在最喜欢的那一页夹好书签，等对方读到时，再告诉他为什么。','shy',['closer','invite','drink'])),
  story:()=>set('detail','story',nod('先别剧透结局。这样下次见面的时候，就有一个只有你们知道的话题了。','happy',['again','invite','drink'])),
  film:()=>set('date','film',nod('散场的时候，片尾字幕还没走完。你会立刻聊感想，还是先坐一会儿？','curious',['talkFilm','sitFilm','invite'])),
  talkFilm:()=>nod('那我会追问你「刚刚哪一幕，你特别想转头看看旁边的人？」','curious',['closer','invite','drink']),
  sitFilm:()=>set('care','quiet',nod('多坐一会儿也好。灯亮起来前，有些话不着急说出口。','soft',['slow','invite','drink'])),
  invite:()=>nod('试试这样开口。「'+invite()+'」这句话听着像你吗？','warm',['yesInvite','gentle','boundary']),
  yesInvite:()=>nod('那就够了。说清自己想见面，也给对方留一点选时间的余地。','happy',['again','care','celebrate']),
  gentle:()=>nod('那改短一点。「忽然想起了'+memory()+'。你有空的时候，一起去吗？」','soft',['yesInvite','slow','enough']),
  care:()=>nod('如果你喜欢的人晚回了消息，你最希望听到的是哪一句？','curious',['tellLater','space','noAdvice']),
  tellLater:()=>set('care','note',nod('「我现在有点忙，晚一点来找你。」不用写很长，能让人放心就好。','soft',['boundary','firstDate','enough'])),
  space:()=>set('care','space',nod('一段不被打扰的时间也很珍贵。你习惯提前说一声，还是忙完再联系？','curious',['tellLater','later','boundary'])),
  later:()=>nod('那可以先约好，忙的时候彼此不用守着手机。遇到急事再直接打电话。','warm',['firstDate','enough','drink']),
  boundary:()=>nod('有些话说出来，反而会更自在。比如「我想慢慢熟悉你，可以先从朋友做起吗？」','soft',['slow','closer','owner']),
  slow:()=>set('pace','slow',nod('嗯，让下次见面自然地发生。今天先记住对方喝汽水的口味，就很好了。','soft',['drink','again','enough'])),
  closer:()=>set('pace','close',nod('那就认真说一句「今天和你在一起，我很开心」。说完停一停，等对方回应。','shy',['invite','drink','again'])),
  star:()=>nod('别擦掉哦。过一会儿，星星尖上会挂一颗小小的水珠。','soft',['quiet','care','enough']),
  keep:()=>nod('我在想，喜欢一个人的时候，你会先记住他的声音，还是他的小习惯？','curious',['habit','sound','drink']),
  habit:()=>nod('比如每次说「再坐一会儿」，手就会不自觉地转一转杯子。你发现了吗？','shy',['notice','firstDate','drink']),
  sound:()=>nod('一句「我到家了」，光听语气，就知道那个人今天过得怎么样。','soft',['care','owner','drink']),
  drink:()=>nod('给你换杯汽水吧。今晚，想喝哪一种？','happy',['cherry','lime','orange']),
  celebrate:()=>nod('先为这件好事碰个杯吧。你来挑口味，我来数三二一。','happy',['cherry','lime','orange']),
  raise:()=>nod('举起你手边的杯子吧。三、二……','warm',['toast','laterDrink','start']),
  laterDrink:()=>nod('那就放在手边。等你想喝的时候，点一下杯子就好。','warm',['day','firstDate','owner']),
  after:()=>nod((trail.form==='D'?'刚才那团雪……被你认出来啦。':'刚才杯子比我还大，差一点就抱不住了。')+(trail.date?'还记得我们说的'+memory()+'吗？':trail.mood==='tired'?'现在，想再歇一会儿吗？':'这一杯，想敬谁呢？'),'shy',trail.date?['invite','again','enough']:trail.mood==='tired'?['quiet','light','enough']:['toMe','toUs','owner']),
  toMe:()=>nod('敬今天的你。哪怕只是把漫长的一天过完了，也值得碰一下杯。','warm',['day','quiet','enough']),
  toUs:()=>nod('那就敬这一次碰面。还好，今晚我们都选了靠窗的位置。','shy',['firstDate','again','enough']),
  again:()=>nod('下次见面，'+(trail.date?'就从'+memory()+'开始吧。':'还坐这张小桌，好吗？')+'你那杯'+taste()+'，我也记住了。','happy',['enough','firstDate','drink']),
  enough:()=>nod(trail.date?'我会记得这场关于'+memory()+'的谈话。要不要在离开前，再约一句？':trail.care==='quiet'?'刚才那段安静的时间，我很喜欢。回去的路上慢一点。':'谢谢你坐下来陪我聊。窗外雪小了，回去的路上慢一点。','soft',trail.date?['invite','leave','start']:['leave','stay','start']),
  leave:()=>nod('晚安。'+(trail.detail==='lights'?'回去时，记得替我数一数那排小灯。':trail.detail==='poem'?'愿你今晚梦到那首诗的下一行。':trail.mood==='tired'?'剩下的事，留给明天吧。':'下次见面，再告诉我雪停之后的事吧。'),'hush',['start','again','stay']),
  hello:()=>nod('嗯？我在听呀。你刚才是不是有句话没说完？','curious',['day','care','firstDate']),
  free:()=>nod('我还没听懂这一句。你想聊的是自己、想认识的人，还是你期待的相处方式？','thought',['day','owner','care']),
  private:()=>nod('具体的联系方式和行程，要由本人决定要不要分享。我们可以先想想怎么开口。','soft',['invite','boundary','start'])
 };
 const captions={
  start:'换个话题',day:'先聊聊我',owner:'想认识站长',drink:'碰一杯吧',good:'有件好事',tired:'有点累了',stay:'陪我坐坐',
  share:'想和人分享',small:'一件小事',celebrate:'庆祝一下',notice:'我也看到了',enough:'今晚聊到这儿',same:'我也会这样',
  firstDate:'第一次见面',care:'聊聊相处',listen:'听我说说',light:'轻松一点',stuck:'有件事卡住了',long:'一整天都累',quiet:'一起看雪',
  advice:'给我个建议',noAdvice:'听我说就好',boundary:'聊聊边界',keep:'你来挑话题',prints:'猫的脚印',foot:'两排脚印',hot:'一杯热饮',
  walk:'沿河散步',book:'逛旧书店',film:'看场电影',star:'画颗星星',back:'诺亚？',moreQuiet:'再坐一会儿',leave:'晚安，诺亚',
  easy:'很自在',busy:'想找点事做',works:'他的作品',weekend:'周末怎么过',ask:'问问站长',detail:'一个小细节',hobby:'聊聊兴趣',
  askCard:'抽一张话题',create:'我也做过',lights:'有灯的那条',snow:'听听雪声',invite:'试着邀约',slow:'慢慢来',closer:'再靠近一点',
  poem:'一本诗集',story:'一本小说',again:'下次见面',talkFilm:'马上聊',sitFilm:'再坐一会',yesInvite:'就这么说',gentle:'委婉一些',
  tellLater:'晚些来找你',space:'彼此留点空间',later:'忙完再说',habit:'小习惯',sound:'声音',cherry:'樱桃',lime:'青柠',orange:'香橙',
  toast:'一起碰杯',laterDrink:'先放一会儿',toMe:'敬自己',toUs:'敬这次碰面',raise:'举杯',after:'放下杯子',hello:'轻声叫她',free:'再说一句',private:'聊聊隐私'
 };
 function match(raw,current){
  const t=String(raw).trim().replace(/\s/g,'');
  if(/电话|微信|地址|隐私|联系方式|身份证|住哪|账号/.test(t))return 'private';
  if(/站长|博主|作者|他平时|他喜欢/.test(t)){
   if(/周末|休息日|放假|假期/.test(t))return 'weekend';
   if(/作品|做过|项目|制作|游戏/.test(t))return 'works';
   if(/邀请|约他|约站长/.test(t))return 'invite';
   return 'owner';
  }
  const direct=Object.keys(captions).find(k=>captions[k]===t&&scene[k]);if(direct)return direct;
  for(const [k,re] of [
    ['leave',/再见|拜拜|回家了|晚安|下次再/],['quiet',/不想说|不说话|不想聊|安静|发呆|看雪/],['noAdvice',/不用建议|别劝|听我说|不要建议/],
    ['tired',/不开心|不太好|难受|孤单|焦虑|压力|难过|心烦|失落|累|疲惫|加班|辛苦|糟糕|委屈|烦恼/],['good',/开心|高兴|好消息|升职|通过了|成功|好事|快乐|很棒/],
    ['stay',/坐坐|陪我|陪陪|陪着/],['drink',/碰杯|汽水|喝一|干杯|举杯/],['walk',/走走|散个?步|河边/],['book',/书店|看书|阅读/],['film',/电影|影片/],
    ['firstDate',/见面|约会|周末|去哪/],['boundary',/界限|边界|朋友做起/],['slow',/慢慢来|紧张|害羞/],['closer',/表白|心动|喜欢你|喜欢他/],
    ['care',/关心|相处|关系|感情|恋爱|消息/],['hobby',/兴趣|爱好/],['hello',/你好|诺亚|晚上好|在吗|早安|嗨|哈喽/]
  ])if(re.test(t))return k;
  if(/^(是|好|嗯|好的|好呀|可以|愿意|当然|好吧)[呀啊呢吧。！!]*$/.test(t)&&scene[current])return scene[current]().options[0];
  return 'free';
 }
 function reset(cup){for(const k in trail)delete trail[k];trail.flavor=cup.flavor;trail.form=cup.form}
 return {scene,captions,trail,match,reset,taste};
}

// Luyện thi Cambridge: bộ từ theo chủ đề (lấy từ 1.000 từ cốt lõi) và mẫu ngữ pháp.
// Danh sách do app tự biên soạn để luyện tập, không phải danh sách chính thức của Cambridge.

const set = (level, key, title, words) => ({ id: `${level}-${key}`, level, title, words: words.split(',').map((w) => w.trim()) });

export const CAMBRIDGE_SETS = [
  set('Starters', 'animals', 'Con vật', 'cat,dog,bird,fish,duck,horse,cow,sheep,frog,snake,monkey,elephant'),
  set('Starters', 'family', 'Gia đình và bạn bè', 'family,mother,father,sister,brother,baby,grandma,grandpa,friend,man,woman,child'),
  set('Starters', 'body', 'Cơ thể', 'head,hair,face,eye,ear,nose,mouth,arm,hand,leg,foot,body'),
  set('Starters', 'food', 'Đồ ăn thức uống', 'apple,banana,bread,egg,rice,cake,milk,water,juice,carrot,chicken,ice cream'),
  set('Starters', 'home', 'Nhà và đồ đạc', 'house,bedroom,bathroom,kitchen,living room,garden,table,chair,bed,sofa,lamp,door'),
  set('Starters', 'school', 'Lớp học', 'school,teacher,book,pen,pencil,ruler,desk,bag,board,paper,crayon,eraser'),
  set('Starters', 'colors', 'Màu và số', 'red,blue,yellow,green,orange,pink,black,white,one,two,three,ten'),
  set('Starters', 'toys', 'Đồ chơi và đi lại', 'ball,doll,kite,robot,game,balloon,car,bus,bike,train,plane,boat'),
  set('Movers', 'town', 'Thành phố', 'city,town,village,street,park,zoo,market,shop,supermarket,hospital,cinema,station'),
  set('Movers', 'weather', 'Thời tiết', 'weather,sunny,rainy,cloudy,windy,snowy,hot,cold,rainbow,snow,rain,wind'),
  set('Movers', 'clothes', 'Quần áo', 'shirt,dress,skirt,trousers,shorts,coat,sweater,hat,shoe,boot,sock,scarf'),
  set('Movers', 'health', 'Sức khỏe', 'doctor,nurse,dentist,sick,fever,cough,headache,toothache,medicine,hurt,healthy,rest'),
  set('Movers', 'nature', 'Thiên nhiên', 'tree,flower,grass,leaf,river,lake,sea,mountain,forest,island,waterfall,field'),
  set('Movers', 'daily', 'Việc hằng ngày', 'wake up,get up,wash,brush,eat,drink,read,write,clean,help,study,sleep'),
  set('Movers', 'feelings', 'Cảm xúc và miêu tả', 'happy,sad,angry,tired,scared,surprised,bored,strong,weak,clever,quiet,loud'),
  set('Movers', 'time', 'Ngày trong tuần', 'monday,tuesday,wednesday,thursday,friday,saturday,sunday,week,weekend,today,tomorrow,yesterday'),
  set('Flyers', 'jobs', 'Nghề nghiệp', 'farmer,cook,driver,police officer,firefighter,singer,painter,pilot,builder,astronaut,scientist,job'),
  set('Flyers', 'travel', 'Du lịch', 'travel,trip,ticket,passport,suitcase,tent,country,world,flag,visit,arrive,adventure'),
  set('Flyers', 'space', 'Vũ trụ', 'space,planet,earth,galaxy,alien,spaceship,telescope,satellite,universe,sunrise,sunset,explore'),
  set('Flyers', 'story', 'Truyện cổ tích', 'king,queen,prince,princess,castle,dragon,witch,wizard,giant,pirate,treasure,knight'),
  set('Flyers', 'tech', 'Công nghệ', 'screen,keyboard,laptop,internet,video,email,message,button,battery,machine,electricity,password'),
  set('Flyers', 'places', 'Địa lý', 'ocean,desert,jungle,volcano,valley,cave,stream,path,north,south,east,west'),
  set('Flyers', 'seasons', 'Mùa và tháng', 'spring,summer,autumn,winter,january,march,may,july,august,october,december,calendar'),
  set('Flyers', 'describe', 'Miêu tả', 'beautiful,dangerous,delicious,different,important,special,expensive,cheap,difficult,dark,same,safe'),
];

// Mỗi câu: ['c', câu có ___, đáp án, [đáp án sai]] | ['f', câu có ___, đáp án] | ['o', câu cần xếp]
const g = (level, key, title, explain, items) => ({ id: `${level}-g-${key}`, level, title, explain, items });

export const GRAMMAR = [
  g('Starters', 'be', 'am, is, are', 'I đi với am. He, she, it đi với is. You, we, they đi với are.', [
    ['c', 'I ___ six years old.', 'am', ['is', 'are']], ['c', 'She ___ my sister.', 'is', ['am', 'are']],
    ['f', 'They ___ happy. (am/is/are)', 'are'], ['f', 'The dog ___ big. (am/is/are)', 'is'], ['o', 'We are good friends']]),
  g('Starters', 'a-an', 'a và an', 'Dùng an trước từ bắt đầu bằng âm a, e, i, o, u. Còn lại dùng a.', [
    ['c', 'It is ___ apple.', 'an', ['a', 'two']], ['c', 'I have ___ cat.', 'a', ['an', 'many']],
    ['f', 'This is ___ egg. (a/an)', 'an'], ['f', 'He is ___ teacher. (a/an)', 'a'], ['o', 'I can see an elephant']]),
  g('Starters', 'can', 'can và can’t', 'can là có thể, can’t là không thể. Sau can dùng động từ nguyên mẫu.', [
    ['c', 'Birds can ___.', 'fly', ['flies', 'flying']], ['c', 'A fish ___ walk.', "can't", ['can', 'is']],
    ['f', 'I can ___ a bike. (ride)', 'ride'], ['f', 'She can ___. (swim)', 'swim'], ['o', 'Can you sing a song?']]),
  g('Starters', 'plural', 'Số nhiều', 'Từ hai cái trở lên thì thêm s. Sau x, ch, sh, s thì thêm es.', [
    ['c', 'I have two ___.', 'cats', ['cat', 'cates']], ['c', 'There are three ___.', 'boxes', ['boxs', 'box']],
    ['f', 'Five ___ (apple)', 'apples'], ['f', 'Two ___ (dress)', 'dresses'], ['o', 'I have ten fingers']]),
  g('Starters', 'have', 'have got / has got', 'I, you, we, they dùng have. He, she, it dùng has.', [
    ['c', 'She ___ got long hair.', 'has', ['have', 'is']], ['c', 'I ___ got a kite.', 'have', ['has', 'am']],
    ['f', 'He ___ got a dog. (have/has)', 'has'], ['f', 'We ___ got a car. (have/has)', 'have'], ['o', 'They have got a big house']]),
  g('Starters', 'prep', 'in, on, under', 'in là trong, on là trên, under là dưới.', [
    ['c', 'The fish is ___ the water.', 'in', ['on', 'under']], ['c', 'The book is ___ the table. (ở trên)', 'on', ['in', 'under']],
    ['f', 'The cat is ___ the bed. (ở dưới)', 'under'], ['f', 'The toys are ___ the box. (ở trong)', 'in'], ['o', 'The ball is under the chair']]),
  g('Starters', 'thisthat', 'this, that, these, those', 'this và these chỉ vật gần. that và those chỉ vật xa. these, those dùng cho số nhiều.', [
    ['c', '___ are my shoes. (ở gần)', 'These', ['This', 'That']], ['c', '___ is a star. (ở xa)', 'That', ['These', 'Those']],
    ['f', '___ is my pen. (ở gần)', 'This'], ['f', '___ are birds. (ở xa)', 'Those'], ['o', 'This is my new bag']]),
  g('Starters', 'like', 'I like / I don’t like', 'Sau like có thể dùng danh từ số nhiều hoặc động từ thêm ing.', [
    ['c', 'I like ___.', 'bananas', ['a banana is', 'banana are']], ['c', 'I ___ like snakes.', "don't", ['not', "isn't"]],
    ['f', 'I like ___. (swim)', 'swimming'], ['f', 'Do you ___ milk? (thích)', 'like'], ['o', 'I do not like onions']]),

  g('Movers', 'ps', 'Hiện tại đơn', 'He, she, it thì động từ thêm s hoặc es.', [
    ['c', 'She ___ to school every day.', 'goes', ['go', 'going']], ['c', 'They ___ football on Sunday.', 'play', ['plays', 'playing']],
    ['f', 'He ___ TV at night. (watch)', 'watches'], ['f', 'My mum ___ well. (cook)', 'cooks'], ['o', 'I get up at six']]),
  g('Movers', 'pc', 'Đang làm gì', 'am/is/are + động từ thêm ing.', [
    ['c', 'Look! The baby ___.', 'is sleeping', ['sleep', 'sleeps']], ['c', 'We are ___ a cake.', 'making', ['make', 'makes']],
    ['f', 'She is ___ now. (run)', 'running'], ['f', 'I am ___ a book. (read)', 'reading'], ['o', 'They are playing in the park']]),
  g('Movers', 'past-be', 'was và were', 'Quá khứ của am, is là was. Của are là were.', [
    ['c', 'I ___ at home yesterday.', 'was', ['were', 'am']], ['c', 'They ___ at the zoo.', 'were', ['was', 'are']],
    ['f', 'It ___ sunny yesterday. (was/were)', 'was'], ['f', 'We ___ very tired. (was/were)', 'were'], ['o', 'Where were you last night?']]),
  g('Movers', 'past', 'Quá khứ đơn', 'Động từ thường thêm ed. Một số từ đổi hẳn: go thành went, see thành saw.', [
    ['c', 'We ___ to the beach last week.', 'went', ['go', 'goes']], ['c', 'I ___ a rainbow yesterday.', 'saw', ['see', 'seeing']],
    ['f', 'She ___ her room. (clean)', 'cleaned'], ['f', 'He ___ an apple. (eat)', 'ate'], ['o', 'I played football yesterday']]),
  g('Movers', 'compare', 'So sánh hơn', 'Tính từ ngắn thêm er rồi thêm than.', [
    ['c', 'An elephant is ___ than a dog.', 'bigger', ['big', 'biggest']], ['c', 'My bag is heavier ___ yours.', 'than', ['then', 'that']],
    ['f', 'A car is ___ than a bike. (fast)', 'faster'], ['f', 'My dad is ___ than me. (tall)', 'taller'], ['o', 'A mouse is smaller than a cat']]),
  g('Movers', 'there', 'There is / There are', 'Một cái dùng there is, nhiều cái dùng there are.', [
    ['c', 'There ___ a bird in the tree.', 'is', ['are', 'be']], ['c', 'There ___ two chairs.', 'are', ['is', 'am']],
    ['f', 'There ___ some water in the glass. (is/are)', 'is'], ['f', 'How many pens ___ there? (is/are)', 'are'], ['o', 'There are many fish in the lake']]),
  g('Movers', 'must', 'must và mustn’t', 'must là phải làm, mustn’t là cấm làm.', [
    ['c', 'You ___ wash your hands.', 'must', ["mustn't", 'are']], ['c', 'You ___ play with fire.', "mustn't", ['must', 'can']],
    ['f', 'We must ___ quiet. (be)', 'be'], ['f', 'You must ___ your homework. (do)', 'do'], ['o', 'You must not run here']]),
  g('Movers', 'adv', 'Trạng từ cách thức', 'Thêm ly vào tính từ để tả cách làm. good thành well.', [
    ['c', 'The turtle walks ___.', 'slowly', ['slow', 'slower']], ['c', 'She sings very ___.', 'well', ['good', 'goodly']],
    ['f', 'He runs ___. (quick)', 'quickly'], ['f', 'Carry it ___. (careful)', 'carefully'], ['o', 'Please speak quietly']]),

  g('Flyers', 'future', 'Tương lai với will', 'will + động từ nguyên mẫu. Phủ định là won’t.', [
    ['c', 'I ___ visit grandma tomorrow.', 'will', ['was', 'did']], ['c', 'It will ___ sunny.', 'be', ['is', 'being']],
    ['f', 'She will ___ us later. (call)', 'call'], ['f', 'He ___ come today. (will not)', "won't/will not"], ['o', 'We will have a party']]),
  g('Flyers', 'going', 'be going to', 'Dùng khi đã định sẵn việc sẽ làm.', [
    ['c', 'I am going ___ swim.', 'to', ['at', 'for']], ['c', 'They ___ going to travel.', 'are', ['is', 'am']],
    ['f', 'She ___ going to cook. (am/is/are)', 'is'], ['f', 'We are going to ___ a film. (watch)', 'watch'], ['o', 'What are you going to do?']]),
  g('Flyers', 'perfect', 'Đã từng (have + V3)', 'I have, he has + quá khứ phân từ.', [
    ['c', 'I have ___ a whale.', 'seen', ['saw', 'see']], ['c', 'She ___ finished her homework.', 'has', ['have', 'is']],
    ['f', 'We have ___ sushi. (eat)', 'eaten'], ['f', 'Have you ever ___ to Hue? (be)', 'been'], ['o', 'He has lost his key']]),
  g('Flyers', 'super', 'So sánh nhất', 'the + tính từ thêm est, hoặc the most + tính từ dài.', [
    ['c', 'The whale is ___ animal.', 'the biggest', ['bigger', 'the bigger']], ['c', 'It is the ___ beautiful flower.', 'most', ['more', 'much']],
    ['f', 'He is the ___ boy in class. (tall)', 'tallest'], ['f', 'This is the ___ day. (good)', 'best'], ['o', 'Summer is the hottest season']]),
  g('Flyers', 'should', 'should và shouldn’t', 'Dùng để khuyên nên hoặc không nên.', [
    ['c', 'You are sick. You ___ rest.', 'should', ["shouldn't", 'are']], ['c', 'You ___ eat too much candy.', "shouldn't", ['should', 'must be']],
    ['f', 'You should ___ water. (drink)', 'drink'], ['f', 'He should ___ to bed. (go)', 'go'], ['o', 'Should I wear a coat?']]),
  g('Flyers', 'if', 'Câu điều kiện loại 1', 'If + hiện tại đơn, will + động từ.', [
    ['c', 'If it rains, we ___ stay home.', 'will', ['did', 'were']], ['c', 'If you ___ hard, you will win.', 'try', ['will try', 'tried']],
    ['f', 'If she is hungry, she will ___. (eat)', 'eat'], ['f', 'If it ___ sunny, we will play. (be)', 'is'], ['o', 'I will help you if you ask']]),
  g('Flyers', 'pastc', 'Quá khứ tiếp diễn', 'was/were + động từ thêm ing, tả việc đang làm trong quá khứ.', [
    ['c', 'I ___ sleeping when you called.', 'was', ['were', 'am']], ['c', 'They were ___ TV.', 'watching', ['watch', 'watched']],
    ['f', 'We ___ eating at seven. (was/were)', 'were'], ['f', 'He was ___ a letter. (write)', 'writing'], ['o', 'What were you doing yesterday?']]),
  g('Flyers', 'some', 'some và any', 'some dùng trong câu khẳng định, any trong câu phủ định và câu hỏi.', [
    ['c', 'I have ___ money.', 'some', ['any', 'a']], ['c', 'There is not ___ milk.', 'any', ['some', 'an']],
    ['f', 'Do you have ___ questions? (some/any)', 'any'], ['f', 'She bought ___ apples. (some/any)', 'some'], ['o', 'We do not have any eggs']]),
];

export function grammarQuestions(pattern, rng = Math.random) {
  return pattern.items.map(([type, text, answer, wrong]) => {
    if (type === 'c') {
      const options = [answer, ...wrong].map((v) => [rng(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      return { type: 'gchoice', text, answer, options, sentence: text.replace('___', answer) };
    }
    if (type === 'f') {
      const accept = answer.split('/');
      return { type: 'gfill', text, answer: accept[0], accept, sentence: accept.join(' / ') };
    }
    return { type: 'order', words: text.split(' '), answer: text, sentence: text };
  });
}

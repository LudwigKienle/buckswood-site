// Buckswood Studios catalog: the single list of series and episodes for the
// home page and the player. Add a new episode here and both pages pick it up.
// Files: media/episodes/<file>.mp4 (720x1280) and assets/microdramas/<poster>.jpg.
// date = first release (YYYY-MM-DD). After editing, run `node scripts/build-seo.mjs`
// to rebuild the series pages, sitemap.xml and catalog.json (read by the iOS app).
// Episodes after FREE_EPS are paid: their files go to Vercel Blob, not media/episodes
// (see api/_wallet.js, which has the same two numbers).
window.BW = (function(){
  var FREE_EPS=3,EP_COINS=30;
  // Coins for a rewarded video ad (assets/rewarded.js), same numbers as api/_wallet.js.
  var AD_COINS=5,ADS_PER_DAY=6;
  // Premium plans. Yearly is shown as a monthly price; keep in step with the Stripe prices
  // (api/_lib.js) and YEAR_LIST in api/_meta.js.
  var PLANS={
    month:{id:'month',label:'Monthly',price:'\u20ac4.99',per:'/ month',note:'cancel anytime',value:4.99},
    year:{id:'year',label:'Yearly',price:'\u20ac3.33',per:'/ month',note:'\u20ac39.99 billed once a year',value:39.99,save:'Save 33%'}
  };
  var PACKS=[{id:'c300',coins:300,price:'$2.99'},{id:'c800',coins:800,price:'$6.99',extra:'+15% bonus'},{id:'c1950',coins:1950,price:'$14.99',extra:'+30% bonus',best:true}];
  var series=[
    {id:'fourth-down',title:'Fourth Down',rank:1,
     tags:['Betrayal','Second chance romance','Revenge'],
     hook:'His girlfriend. His best friend. One flight up.',
     log:'Three months ago Jax Monroe was the best quarterback in the league. Tonight he is in a wheelchair at the bottom of the stairs, and his girlfriend is upstairs with his best friend, wearing the wrong jacket. So he climbs. That night he watches the game tape again and sees who let him get hit. And one doctor has known all along that Jax would walk again. He is her father.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/6cafb889-cdaa-466e-8dc6-457fda65522e.mp4',loopImg:'assets/microdramas/down1.jpg',cover:'down1',
     eps:[
      {file:'fourth-down-1',date:'2027-01-02',poster:'down1',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/affff097-35b9-4afe-985d-79b85661ede5.mp4',title:'"Why Are You Wearing His Jacket?" "I Was Cold."',len:'2:00'},
      {file:'fourth-down-2',date:'2027-01-02',poster:'down2',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9d712160-2634-438d-aeb2-3c2f5b464e01.mp4',title:'The Doctor Knew He\'d Walk Again. He Told No One.',len:'2:00'},
      {file:'fourth-down-3',date:'2027-01-02',poster:'down3',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d95a615b-55ea-4414-9720-6fd423827794.mp4',title:'"What Is My Daughter Supposed to Do With Half a Man?"',len:'2:00'},
      {file:'fourth-down-4',date:'2027-01-02',poster:'down4',title:'"Who Told You You\'d Never Walk?" "Her Father."',len:'2:01'},
      {file:'fourth-down-5',date:'2027-01-02',poster:'down5',title:'He Brought the Tape to the Stadium. Then He Stood Up.',len:'2:00'},
      {file:'fourth-down-6',date:'2027-01-02',poster:'down6',title:'"You Asked Me What I Broke. Your Career, Sir."',len:'2:00',isNew:true}]},
    {id:'the-lottery-wife',title:'The Lottery Wife',rank:2,
     tags:['Revenge','Divorce','Second chance romance'],
     hook:'He wants nothing of hers. She just won $92 million.',
     log:'At the divorce table, Bonnie tries three times to tell her husband some good news. He is too busy laughing at her with his new girlfriend. “Whatever it is, keep it,” he says, and signs. It is ninety-two million dollars. Then she hires a dinner date, and the one man who stands up for her puts her back on a horse for the first time in eleven years. But somebody is paying him to make her fall in love.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3d78242b-adeb-4145-94da-a5cf1300fd84.mp4',loopImg:'assets/microdramas/lottery1.jpg',cover:'lottery1',
     eps:[
      {file:'the-lottery-wife-1',date:'2027-01-02',poster:'lottery1',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b78dda9b-00ff-4222-8e60-1b0c10b5f10a.mp4',title:'He Told Her to Keep It. It Was $92 Million.',len:'2:00'},
      {file:'the-lottery-wife-2',date:'2027-01-02',poster:'lottery2',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/51bff99b-dc98-400d-a4db-0603d3d19bae.mp4',title:'They Laughed at Her Table for Two. Then He Sat Down.',len:'2:00'},
      {file:'the-lottery-wife-3',date:'2027-01-02',poster:'lottery3',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/929a2401-6868-4b6f-9d9c-58dcf97687aa.mp4',title:'They Invited Her as a Joke. Then the Lottery Man Walked In.',len:'2:00'},
      {file:'the-lottery-wife-4',date:'2027-01-02',poster:'lottery4',title:'Everyone Gasped. He Already Knew.',len:'2:00'},
      {file:'the-lottery-wife-5',date:'2027-01-02',poster:'lottery5',title:'"That\'s Not What We Paid Him For!" "We?"',len:'2:00'},
      {file:'the-lottery-wife-6',date:'2027-01-02',poster:'lottery6',title:'"He\'s Two Tons. You Move Him!"',len:'2:00',isNew:true}]},
    {id:'table-nine',title:'Table Nine',rank:3,
     tags:['Soldier','Betrayal','Second chance romance'],
     hook:'She saved his seat for 54 years.',
     log:'Every morning for fifty-four years, Ruth has set table nine for her missing husband. The Army said he was never coming back. On Saturday she is supposed to marry the retired postmaster who brought her that news. Then an old trucker walks in out of the rain, asks for a cup of coffee and leaves a paper bird under it. He wrote to her every single year. Somebody kept every letter.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5154028e-02c3-4f18-a49f-a4e8850b2f89.mp4',loopImg:'assets/microdramas/table1.jpg',cover:'table1',
     eps:[
      {file:'table-nine-1',date:'2027-01-01',poster:'table1',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5b9dfe24-4e62-4ab7-b9b0-1ee7dd351442.mp4',title:'He Left a Paper Bird Under the Cup.',len:'2:00'},
      {file:'table-nine-2',date:'2027-01-01',poster:'table2',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9858b008-ecc7-447f-9dea-11da8b34e993.mp4',title:'"I Wrote Her Every Year." "I Know. I Was the Postmaster."',len:'2:00'},
      {file:'table-nine-3',date:'2027-01-01',poster:'table3',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/bfad05ac-278a-44a2-ba3b-506504e7e2d9.mp4',title:'"Tom Avery Is Not Coming Home." Then the Chair Moved.',len:'2:00'},
      {file:'table-nine-4',date:'2027-01-01',poster:'table4',title:'"You\'re Late." Fifty-Four Years Late.',len:'2:00'},
      {file:'table-nine-5',date:'2027-01-01',poster:'table5',title:'He Sold Her Diner. Guess Who Bought It.',len:'2:02'},
      {file:'table-nine-6',date:'2027-01-01',poster:'table6',title:'"Five Years, Sir. Per Letter."',len:'2:00',isNew:true}]},
    {id:'blink-three-times',title:'Blink Three Times',rank:4,
     tags:['Soldier','Betrayal','Family betrayal'],
     hook:'Her daughter was told she was dead.',
     log:'After eleven months overseas, Army medic Erin Keane surprises her daughter at school. “My mommy’s dead,” says Junie. Another woman is sitting in her chair, wearing her grandmother’s ring. Her husband told the town she died a soldier and told a judge she never was one, and on Saturday night they hand him three million dollars for it. But every night, a little girl still points a flashlight at the dark street and blinks three times.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/da94f7ca-b3e4-4bb4-8a28-3d6c5cd64d24.mp4',loopImg:'assets/microdramas/blink1.jpg',cover:'blink1',
     eps:[
      {file:'blink-three-times-1',date:'2027-01-01',poster:'blink1',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f11bad4c-b934-43d2-b682-4a7f4a3b133e.mp4',title:'"My Mommy\'s Dead." She Was Standing Right There.',len:'2:02'},
      {file:'blink-three-times-2',date:'2027-01-01',poster:'blink2',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/2bb7fae1-fd5e-45a6-af65-bf487d4d1224.mp4',title:'"I Didn\'t Say You. I Blinked You."',len:'2:01'},
      {file:'blink-three-times-3',date:'2027-01-01',poster:'blink3',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c1c0c94f-e2ae-48ac-a3c8-8e2e759930a1.mp4',title:'"Nobody Turn On Those Lights!"',len:'2:01'},
      {file:'blink-three-times-4',date:'2027-01-01',poster:'blink4',title:'"Blink Three Times If You Can Hear Me."',len:'2:01'},
      {file:'blink-three-times-5',date:'2027-01-01',poster:'blink5',title:'The Teddy Bear Was Recording.',len:'2:01'},
      {file:'blink-three-times-6',date:'2027-01-01',poster:'blink6',title:'"Junie\'s Mom Is Already Here."',len:'1:58',isNew:true}]},
    {id:'last-roll-call',title:'Last Roll Call',rank:5,
     tags:['Soldier','Betrayal','Secret identity'],
     hook:'She sold his flag for five dollars. To him.',
     log:'After two years in captivity, Sergeant Jonah Ward walks up to his own house. There is a yard sale on the lawn: his boots, his uniform, his dog. And the folded flag from his own funeral, five dollars. His wife does not recognize him. He buys it and asks for a receipt. On Friday his invention sells for two billion dollars, and on Friday night the Army calls his name three times. Nobody ever answers.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/121a581e-6643-4a1a-96a3-b6ccc7d329d5.mp4',loopImg:'assets/microdramas/rollcall1.jpg',cover:'rollcall1',
     eps:[
      {file:'last-roll-call-1',date:'2026-12-31',poster:'rollcall1',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4f555721-44ec-4c55-a826-1e4d34399d73.mp4',title:'She Sold Her Dead Husband\'s Flag for $5. To Him.',len:'2:00'},
      {file:'last-roll-call-2',date:'2026-12-31',poster:'rollcall2',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/85aa55a6-68e1-43c7-9995-a37f383eee41.mp4',title:'"Sir, You\'re Deceased." "I Don\'t Feel Deceased."',len:'2:00'},
      {file:'last-roll-call-3',date:'2026-12-31',poster:'rollcall3',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/558fa8ca-451b-4417-a348-56b847a2184a.mp4',title:'They Called a Dead Man\'s Name Three Times.',len:'2:00'},
      {file:'last-roll-call-4',date:'2026-12-31',poster:'rollcall4',title:'"One Flag. Five Dollars. Paid in Full."',len:'2:00'},
      {file:'last-roll-call-5',date:'2026-12-31',poster:'rollcall5',title:'"Was My Boy Still Alive?"',len:'2:00'},
      {file:'last-roll-call-6',date:'2026-12-31',poster:'rollcall6',title:'A Nurse Called His House. His Wife Picked Up.',len:'2:00',isNew:true}]},
    {id:'the-lineman',title:'The Lineman',rank:6,
     tags:['Secret identity','Family betrayal','Revenge'],
     hook:'He lit up 9,000 homes. Then he came to his.',
     log:'After 41 days in an ice storm, lineman Silas comes home. Every light in his house is on, and his wife is with the man he once carried off a burning pole. But one page in the divorce papers has nothing to do with the divorce: a ninety-nine-year lease, one dollar a year, ending Friday at midnight. Every pole he ever climbed is standing on his own land. And the voice on his radio has known him for three years without ever seeing his face.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d3e250bc-507d-456d-a534-63bf447b8153.mp4',loopImg:'assets/microdramas/lineman1.jpg',cover:'lineman1',
     eps:[
      {file:'the-lineman-1',date:'2026-12-30',poster:'lineman1',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/1762bac8-9fc2-426c-8c4c-77ab7ff8a9ac.mp4',title:'He Turned the Lights On for 9,000 Homes. Then He Came to His.',len:'2:00'},
      {file:'the-lineman-2',date:'2026-12-30',poster:'lineman2',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/abb4b7cf-6bae-47f7-b666-abbdf2fbc81a.mp4',title:'Fired for Not Signing. He Owns Every Pole in the County.',len:'2:00'},
      {file:'the-lineman-3',date:'2026-12-30',poster:'lineman3',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ea3c0f64-817b-42cd-b0ac-fcb5330cbd83.mp4',title:'"This Isn\'t a Signature." "What Does It Say?"',len:'1:52'},
      {file:'the-lineman-4',date:'2026-12-30',poster:'lineman4',title:'Midnight. The Lease Was Over.',len:'2:00'},
      {file:'the-lineman-5',date:'2026-12-30',poster:'lineman5',title:'The Whole Valley Was Dark. They Blamed Him.',len:'2:00'},
      {file:'the-lineman-6',date:'2026-12-30',poster:'lineman6',title:'"Line\'s Dead. I Checked." He Said It Twice.',len:'2:00',isNew:true}]},
    {id:'only-blood',title:'Only Blood',rank:7,
     tags:['Family betrayal','Revenge','Secret identity'],
     hook:'They tested her baby like a horse. Zero percent.',
     log:'At her baby\'s christening, Callie\'s mother-in-law reads out a DNA test: zero percent. Her husband throws her off the family\'s horse farm with the baby in her arms. Callie never touched another man, and the test is real. Only the farrier believes her, because he knows who that paper is really about. Then a judge asks for one more test, and two million dollars show up at the farrier\'s door to make her leave before the results.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9349b6d5-159c-44f4-ad9f-81360edffc4c.mp4',loopImg:'assets/microdramas/blood1.jpg',cover:'blood1',
     eps:[
      {file:'only-blood-1',date:'2026-12-30',poster:'blood1',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/59330db5-60fd-4c16-87a8-9ed5c6d4fe66.mp4',title:'They Tested Her Baby Like a Horse. Zero Percent.',len:'2:00'},
      {file:'only-blood-2',date:'2026-12-30',poster:'blood2',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/0d4c39e4-eab5-42dd-8078-80822d433937.mp4',title:'He Swore the Baby Wasn\'t His. The Judge Handed Him a Swab.',len:'2:00'},
      {file:'only-blood-3',date:'2026-12-30',poster:'blood3',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/68195223-8354-4a3f-a325-f003a2f1a7db.mp4',title:'Two Tests. One Baby. Somebody Lied.',len:'2:00'},
      {file:'only-blood-4',date:'2026-12-30',poster:'blood4',title:'She Made One Rule. It Threw Out Her Own Son.',len:'2:00'},
      {file:'only-blood-5',date:'2026-12-30',poster:'blood5',title:'He Knew the Truth for Ten Years. He Never Said a Word.',len:'2:00'},
      {file:'only-blood-6',date:'2026-12-30',poster:'blood6',title:'"Why Didn\'t You Tell Me?" "You Never Asked My Name."',len:'2:04',isNew:true}]},
    {id:'five-steps',title:'Five Steps',rank:8,
     tags:['Hidden billionaire','Soldier','Family betrayal'],
     hook:'He came home in a wheelchair. She didn\'t come down the steps.',
     log:'Sergeant Beau Brannon comes home after eight months in the hospital. Five steps lead up to his front door, and there is no ramp. At the top stands his fiancée, wearing his brother\'s ring. All he has left is a jar of dirt from the desert his grandfather left him. What nobody knows: that desert is worth twelve billion dollars. And at night, he is learning to stand.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e2daadd1-e19f-49ac-b0ac-4a00c74501ae.mp4',loopImg:'assets/microdramas/steps1.jpg',cover:'steps1',
     eps:[
      {file:'five-steps-1',date:'2026-12-29',poster:'steps1',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e0b4b7c0-620d-430d-88c0-c5e64655a2d0.mp4',title:'He Came Home in a Wheelchair. She Didn\'t Come Down the Steps.',len:'2:00'},
      {file:'five-steps-2',date:'2026-12-29',poster:'steps2',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/52cd3d82-a4ee-4a03-8022-4c0d3824480e.mp4',title:'They Invited Him to the Wedding. For the Photos.',len:'2:00'},
      {file:'five-steps-3',date:'2026-12-29',poster:'steps3',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/dff2b887-323d-4566-a56d-49a9f4ed8122.mp4',title:'"Please Rise." Everyone Did. Except the Groom\'s Brother.',len:'2:00'},
      {file:'five-steps-4',date:'2026-12-29',poster:'steps4',title:'He Stood Up at His Brother\'s Wedding.',len:'2:00'},
      {file:'five-steps-5',date:'2026-12-29',poster:'steps5',title:'The Whole Country Called Him a Liar.',len:'2:00'},
      {file:'five-steps-6',date:'2026-12-29',poster:'steps6',title:'They Never Opened His Letters. So He Read One Out Loud.',len:'2:00',isNew:true}]},
    {id:'she-heard-everything',title:'She Heard Everything',rank:9,
     tags:['Revenge','Betrayal','Cheating'],
     hook:'He kissed his mistress over his wife\'s hospital bed. She was awake.',
     log:'Loretta Quill built a pie company with her own two hands. For seven weeks she has been in a coma, and her husband is planning to sell it all with his mistress, right next to her bed. What he doesn\'t know: she woke up eleven minutes ago. So she keeps her eyes shut and listens. The only ones who know are the daughter-in-law she never liked and an old man everyone thinks is deaf.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e9da7c2a-e30c-45f7-b170-c6bd85e26fa0.mp4',loopImg:'assets/microdramas/heard1.jpg',cover:'heard1',
     eps:[
      {file:'she-heard-everything-1',date:'2026-12-28',poster:'heard1',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ac7e0afe-0950-4a47-9cb5-15071e3b4648.mp4',title:'He Kissed Her Over His Wife\'s Bed. She Was Awake.',len:'2:00'},
      {file:'she-heard-everything-2',date:'2026-12-28',poster:'heard2',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8630414f-1d24-476d-ad9e-037f15ff9b8b.mp4',title:'He Confessed to His Wife. He Thought She Couldn\'t Hear.',len:'2:00'},
      {file:'she-heard-everything-3',date:'2026-12-28',poster:'heard3',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/afa7ee8a-abcd-436b-8e5f-b50bebf927ce.mp4',title:'He Held Her Hand for the Judge. She Squeezed Back.',len:'2:00'},
      {file:'she-heard-everything-4',date:'2026-12-28',poster:'heard4',title:'He Came for Her at Midnight. Someone Else Was in the Bed.',len:'2:00'},
      {file:'she-heard-everything-5',date:'2026-12-28',poster:'heard5',title:'He Said It to a Woman in a Coma. Now She\'s Saying It Back.',len:'2:00'},
      {file:'she-heard-everything-6',date:'2026-12-28',poster:'heard6',title:'He Couldn\'t Wait Three Hours. It Cost Him Everything.',len:'2:00',isNew:true}]},
    {id:'private-beach',title:'Private Beach',rank:10,
     tags:['Hidden billionaire','Romance','Betrayal'],
     hook:'They threw the beach vendor off the sand. He owns the whole resort.',
     log:'The day lifeguard Tess expects a proposal, her boyfriend shows up with her sister and takes her job. The only one on her side is the beach vendor security just threw in the sand. She gives him her couch and brings him to the White Party as her date. Nobody knows he owns the hotel, the pier and every inch of the beach.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3aea71a0-148d-44c9-974f-8d0b2131d5db.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/21b73708-31be-42ac-aa41-d821db07adab.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/21b73708-31be-42ac-aa41-d821db07adab.jpg',
     eps:[
      {file:'private-beach-1',date:'2026-12-28',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/21b73708-31be-42ac-aa41-d821db07adab.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f278a978-b9f8-43af-8119-e2ddddc820ca.mp4',title:'They Threw Him Off the Beach. He Owns It.',len:'2:00'},
      {file:'private-beach-2',date:'2026-12-28',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/7e759710-b8fe-449f-b77f-2794edbb4581.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a7ff6066-f4ec-490e-a21e-a8d0b0f25c8e.mp4',title:'She Let a Homeless Beach Vendor Sleep on Her Couch. Then He Shaved.',len:'2:00'},
      {file:'private-beach-3',date:'2026-12-28',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d4620d60-5216-4819-a48b-5b13a7dfd007.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cdebde6c-ec46-434b-9456-f0998ff0ceb9.mp4',title:'Everyone Wore White. She Wore Red.',len:'2:00'},
      {file:'private-beach-4',date:'2026-12-28',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/6ed99980-5375-406c-8c0e-8f7d6b78aade.jpg',title:'She Saved the Sister Who Betrayed Her. They Blamed Her for It.',len:'2:00'},
      {file:'private-beach-5',date:'2026-12-28',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/998e5835-3378-4d57-80c3-017c46e364cd.jpg',title:'"Get This Bum Off My Beach!" The Bum Signs His Paycheck.',len:'2:00'},
      {file:'private-beach-6',date:'2026-12-28',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d5b2b35a-4d07-453f-bd2f-cf5fe8ca3345.jpg',title:'She Gave Back the Billionaire. He Gave Back the Beach.',len:'2:00',isNew:true}]},
    {id:'he-sees-everything',title:'He Sees Everything',rank:11,
     tags:['Revenge','Betrayal','Cheating'],
     hook:'He can see again. His wife doesn\'t know.',
     log:'Nolan Ashby lost his sight saving a friend from a burning car. Two years later he can see again and comes home with roses to surprise his wife. She is on the sofa with that same friend, and they both think he is still blind. So he keeps the dark glasses on. He has one question left: did she ever love him?',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a958344e-5ee2-47f4-9e2c-7b7ef05b7e2d.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cda21457-ad7e-4843-98dd-1038314e793e.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cda21457-ad7e-4843-98dd-1038314e793e.jpg',
     eps:[
      {file:'he-sees-everything-1',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cda21457-ad7e-4843-98dd-1038314e793e.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3bfce9d7-8323-49bb-827a-40335cfbb38b.mp4',title:'He Got His Sight Back. He Didn\'t Tell His Wife.',len:'2:00'},
      {file:'he-sees-everything-2',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/35a54793-520a-428f-87b6-5b63e4bae269.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/298f9298-7a6a-49f9-a962-3680c559733b.mp4',title:'They Let a Blind Man Talk to a Bush. He Saw Every Face.',len:'1:57'},
      {file:'he-sees-everything-3',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f80725fd-cd91-410e-9c98-fc7cd9fc002a.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/dcb51756-e6bb-4e36-a066-17c3e84ede2d.mp4',title:'"Two More Steps, Honey." His Wife Led Him to the Edge. He Could See It.',len:'2:00'},
      {file:'he-sees-everything-4',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/14e6d402-c333-4338-b028-8ff55a5caab3.jpg',title:'My Ring',len:'2:00'},
      {file:'he-sees-everything-5',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4508efeb-c059-4521-a3a6-7d6c4d828a5d.jpg',title:'The Wrong Person',len:'2:00'},
      {file:'he-sees-everything-6',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d6f726cb-1118-4336-9649-37f498f92868.jpg',title:'Read It',len:'2:00',isNew:true}]},
    {id:'the-favor',title:'The Favor',rank:12,
     tags:['Revenge','Family betrayal','Secret baby'],
     hook:'She carried her best friend\'s baby. It was her own.',
     log:'Molly is carrying a baby for her best friend Celine, as a favor. Then the ultrasound shows six toes on one foot, and only one family has those: Molly\'s. Her husband stole her last embryo and asked her to carry it for the other woman. And Celine, who has no idea, has just written a contract that gives the child to its biological mother.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/affb595a-38e9-4805-b4b4-53683fe84ce5.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3ab2a41a-74c2-46f6-a062-421353e38640.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3ab2a41a-74c2-46f6-a062-421353e38640.jpg',
     eps:[
      {file:'the-favor-1',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3ab2a41a-74c2-46f6-a062-421353e38640.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e50b5cc0-0ce0-471e-8c34-1bb4cedc857b.mp4',title:'She Carried Her Best Friend\'s Baby. Then the Ultrasound Showed Six Toes.',len:'2:00'},
      {file:'the-favor-2',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a56b020b-b9e5-4940-a328-df34635ae2bb.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/74592814-a34f-4f02-9013-c3115ca180a1.mp4',title:'"The Fourth One Was Signed Out. By You." She Never Signed.',len:'2:00'},
      {file:'the-favor-3',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9a703f62-8570-4d9b-84ac-8a4efe579d69.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/968bdb01-b002-48fa-a01f-3406345c386e.mp4',title:'She Wrote the Contract Herself. She Didn\'t Know Whose Baby It Was.',len:'2:00'},
      {file:'the-favor-4',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/7be86f75-3828-48a9-8181-bb82ea427c75.jpg',title:'First Breath',len:'2:00'},
      {file:'the-favor-5',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4b8347bf-872e-4dc3-aa23-da34666af227.jpg',title:'Leave the Sock On',len:'2:00'},
      {file:'the-favor-6',date:'2026-12-27',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/865f4648-8b3a-41d0-af94-793a05eadd72.jpg',title:'Nothing',len:'2:00',isNew:true}]},
    {id:'the-night-nanny',title:'The Night Nanny',rank:13,
     tags:['Revenge','Hidden identity','Family betrayal'],
     hook:'He took her baby. His new girlfriend hired her as the nanny.',
     log:'Leah loses her baby in court because she hears a man whispering through the baby monitor every night. Three weeks later her ex needs a night nanny, and his new girlfriend hires the real mother without knowing it. He had speakers put in every room of the house. Then he starts talking.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8a626bb5-af2e-4b50-b63e-d3300264f6f0.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d4b4dedf-94ca-4b6e-957a-1ffebaa3dd54.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d9ca2018-7a96-444e-8f78-dda01be3e504.jpg',
     eps:[
      {file:'the-night-nanny-1',date:'2026-12-26',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d9ca2018-7a96-444e-8f78-dda01be3e504.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/df75807b-b4e9-4bed-8769-b15385017d1d.mp4',title:'His New Girlfriend Hired a Nanny. It Was the Baby\'s Real Mother.',len:'2:00'},
      {file:'the-night-nanny-2',date:'2026-12-26',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/bdcecedd-e438-4fae-bf15-c0881972b35b.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/0412c622-ed11-4d14-91fa-b292fcdfe6b4.mp4',title:'She Showed the Nanny How Her Boyfriend Drove His Ex Crazy. The Nanny WAS the Ex.',len:'2:00'},
      {file:'the-night-nanny-3',date:'2026-12-26',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/1606652b-7a95-45db-927b-d199dc7ed1da.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/bc7f40ff-f433-437b-b890-521a4f493a52.mp4',title:'He Confessed Everything. The Baby Monitor Was On.',len:'2:00'},
      {file:'the-night-nanny-4',date:'2026-12-26',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f02868a7-7c7a-46f5-9339-b67cad61934e.jpg',title:'My House',len:'2:00'},
      {file:'the-night-nanny-5',date:'2026-12-26',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/20dbab4d-6bc3-456e-8be7-218ece297698.jpg',title:'Three Forms',len:'2:00'},
      {file:'the-night-nanny-6',date:'2026-12-26',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/84aff6b8-6970-4665-a9b0-99d4ee20fb73.jpg',title:'So Do I',len:'2:00',isNew:true}]},
    {id:'any-objections',title:'Any Objections?',rank:14,
     tags:['Revenge','Family betrayal','Romance'],
     hook:'She delivered the wedding flowers. The groom was her husband.',
     log:'Delia is nine months pregnant when she delivers the flowers to an engagement party. The groom is her husband, and in front of every guest he says he has never seen her before. Two weeks later the judge asks if anyone objects, and the hand that goes up belongs to the bride.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b35e4688-8e0f-4a54-b685-493a8a82a759.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/2eeb30a2-b168-4ed4-adb1-ab83c7ffa219.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/01377a6b-6972-4112-9509-1e2f151bf5a8.jpg',
     eps:[
      {file:'any-objections-1',date:'2026-12-25',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/01377a6b-6972-4112-9509-1e2f151bf5a8.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/abe4f369-e922-4135-9326-f376da77e2a0.mp4',title:'She Delivered the Wedding Flowers. The Groom Was Her Husband.',len:'2:00'},
      {file:'any-objections-2',date:'2026-12-25',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/dd546c78-0283-40dc-a588-43f6e2b79c0b.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/341e776d-92b8-46d6-bbed-e95cfbb57f7c.mp4',title:'He Swore He Had No Wife. She Was Standing Behind the Door.',len:'2:00'},
      {file:'any-objections-3',date:'2026-12-25',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/822c020c-f29c-4ed4-92b3-668f84b84044.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ed240e27-df9a-44e5-8ce9-d1417e0fc6a0.mp4',title:'"Any Objections?" Then the Bride Raised Her Hand.',len:'2:00'},
      {file:'any-objections-4',date:'2026-12-25',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/18cca217-9245-46ad-ae27-6576660a09b1.jpg',title:'I Do',len:'2:00'},
      {file:'any-objections-5',date:'2026-12-25',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/2fdbc47b-028a-49b2-b2e3-80977f32615f.jpg',title:'M for Marcy',len:'2:00'},
      {file:'any-objections-6',date:'2026-12-25',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/38eba7de-fab6-46d7-af49-2eed3565c0c0.jpg',title:'No Objections',len:'2:00',isNew:true}]},
    {id:'the-late-mrs-thorpe',title:'The Late Mrs. Thorpe',rank:15,
     tags:['Revenge','Hidden identity','Family betrayal'],
     hook:'She went to her own funeral. Her husband was the one crying.',
     log:'Audrey Thorpe sits veiled at her own funeral, holding her baby. Her husband Colin is crying, and her best friend Simone is wearing her pearls. On Friday he collects five million dollars, if he swears he tried to save her. She has one week to make the whole town hear the truth.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8ca11fbf-f84b-460a-8b2c-8e28105d5510.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/fc085b87-f797-4e67-acea-d5d9f583e89a.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/30065917-1ee2-4f35-a8e3-d7a14d921887.jpg',
     eps:[
      {file:'the-late-mrs-thorpe-1',date:'2026-12-24',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/30065917-1ee2-4f35-a8e3-d7a14d921887.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/08349f3c-d206-41b8-97f4-56b6a232f9d2.mp4',title:'She Went to Her Own Funeral. Her Husband Was the One Crying.',len:'2:00'},
      {file:'the-late-mrs-thorpe-2',date:'2026-12-24',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/76675c2a-ce48-4343-a007-3ccd993a7046.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5ea2e7a6-1aee-426b-bec3-7874e0353e87.mp4',title:'She Sold the Dead Wife\'s Wedding Dress for $40. To the Dead Wife.',len:'2:00'},
      {file:'the-late-mrs-thorpe-3',date:'2026-12-24',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/455e7493-70d1-42c4-99d1-d0e1e5f6d3bc.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e380efa7-2ef9-4c0e-9973-702e2b96cf47.mp4',title:'"If My Wife Walks Through That Door, She Can Have It All!"',len:'2:00'},
      {file:'the-late-mrs-thorpe-4',date:'2026-12-24',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/0a65d5ac-688f-4a02-bc64-afadfd2d8dbb.jpg',title:'Sorry I\'m Late',len:'2:00'},
      {file:'the-late-mrs-thorpe-5',date:'2026-12-24',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/764298b1-849a-4fa6-945a-95e995a12d72.jpg',title:'Radio Silence',len:'2:00'},
      {file:'the-late-mrs-thorpe-6',date:'2026-12-24',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b5ea78b6-1808-4b80-b669-0d9c5c4babe7.jpg',title:'All Lights On',len:'2:00',isNew:true}]},
    {id:'married-to-the-valet',title:'Married to the Valet',rank:16,
     tags:['Hidden billionaire','Forced marriage','Romance'],
     hook:'Forced to marry the valet. He is the billionaire.',
     log:'At the altar, Ivy\'s own sister takes her groom, and the family forces her to marry the valet instead. Nobody knows that "Kevin" is the billionaire whose money they are all waiting for. A forced wedding, a room above the garage, and one old brass key he has kept for 22 years.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b3620a09-7576-4547-a619-027089b82884.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c99ba0a0-ca06-4dfa-bd93-d2268e403f9e.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ed2f8ceb-a73d-46d7-bd12-5e680aa61428.jpg',
     eps:[
      {file:'married-to-the-valet-1',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ed2f8ceb-a73d-46d7-bd12-5e680aa61428.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/fff679b9-cf13-4cd7-8360-6bdda8d717ad.mp4',title:'Her sister stole the groom at the altar. So they made her marry the valet.',len:'2:00'},
      {file:'married-to-the-valet-2',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e7aa349f-9ae2-43bb-aaca-c227c8e401c1.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/80dc0ad8-16fd-4028-93fb-88fa75ad3d3b.mp4',title:'They threw coins at the valet and told him to dance. Then he danced.',len:'2:00'},
      {file:'married-to-the-valet-3',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/83934aa2-1090-4140-b8ff-38ffc2a55c62.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9b44b026-9c5b-454d-a93a-f3778f69c400.mp4',title:'They made her kneel for the billionaire. Then the valet sat down in his chair.',len:'2:00'},
      {file:'married-to-the-valet-4',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/674bccaa-c845-4d3d-9f53-a44862059ca4.jpg',title:'Until Friday',len:'2:00'},
      {file:'married-to-the-valet-5',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cd866c5f-b141-45d3-8cb1-d6e027843ee6.jpg',title:'The Old Key',len:'2:00'},
      {file:'married-to-the-valet-6',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a75195f6-91a1-41e2-be5a-eaa5085599ba.jpg',title:'Nine A.M.',len:'2:00',isNew:true}]},
    {id:'seat-2a',title:'Seat 2A',rank:17,
     tags:['Christmas','Hidden billionaire','Family betrayal'],
     hook:'They put Grandpa by the toilet. He owns the airline.',
     log:'At the gate, Henry\'s daughter-in-law takes his first class ticket and sends him to row 38, next to the toilet. Nobody in his family knows he still owns the airline. Then the captain reads the passenger list. A Christmas flight to Aspen, one kind flight attendant, and a family that never asked what he did, only what he had.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cfb3a6a4-b050-44e5-ab93-8fc438980502.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/caf407a4-93ac-4073-8867-a94034bca2d4.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a6c9d5ed-95c4-4c2d-9366-7873aed801d1.jpg',
     eps:[
      {file:'seat-2a-1',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a6c9d5ed-95c4-4c2d-9366-7873aed801d1.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ac49f0ad-2e87-43e6-94c3-9856f321aa3c.mp4',title:'They put Grandpa in the last row, next to the toilet. He owns the airline.',len:'2:00'},
      {file:'seat-2a-2',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c029f858-4425-4137-b5c3-5b38ca2a7f7e.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cfaffcaf-6d08-4c55-9c80-c36910df64a4.mp4',title:'She accused the flight attendant of stealing. Grandpa knew where it was.',len:'2:00'},
      {file:'seat-2a-3',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c40b7b92-bd60-4a1a-b166-06d1b142f50c.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/1c38c7fb-0b63-48c1-b3f4-4af121074742.mp4',title:'The captain made one announcement. The whole plane turned around.',len:'2:00'},
      {file:'seat-2a-4',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/45162049-8b1a-4822-8269-9cc434cf471a.jpg',title:'Wheels Down',len:'2:00'},
      {file:'seat-2a-5',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ab8c2705-cc74-4d1f-927b-f6f6881c51d9.jpg',title:'Due Diligence',len:'2:00'},
      {file:'seat-2a-6',date:'2026-12-23',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/42cea221-a93e-48d9-8be1-25c148f5b43a.jpg',title:'Seat 2A',len:'2:00',isNew:true}]},
    {id:'the-prenup',title:'The Prenup',rank:18,
     tags:['Revenge','Betrayal','Hidden heiress'],
     hook:'He wanted half of everything. He never read the prenup. She wrote it.',
     log:'Nine days after giving birth, hotel heiress Hannah Whitmore comes home to find her best friend Paige in her robe and her husband Blake asking for a divorce. He wants half of everything, because that is what the prenup says. He never read it. Hannah wrote it. Page 14 says a cheater gets nothing. Page 9 says something even worse for Blake. All she has to do is wait until he lies under oath.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/03929b60-a8fb-4642-8f51-3dd15d360977.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b8bf8961-9b2b-4cb1-b3a7-2b6cd776eed4.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/6c7ca4d3-9b70-4ffa-abf4-a78230f3717f.jpg',
     eps:[
      {file:'the-prenup-1',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/6c7ca4d3-9b70-4ffa-abf4-a78230f3717f.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f50d91d5-2182-4572-8e7b-71f16c509040.mp4',title:'Nine days after the birth, her best friend was wearing her robe.',len:'2:00'},
      {file:'the-prenup-2',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/fe72b83a-1cba-4b7e-b55f-e94f83e21eea.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/7541b20c-d8a0-4fea-8cb1-a071528e4b9b.mp4',title:'He threw out his baby\'s crib to make room for her shoes.',len:'2:00'},
      {file:'the-prenup-3',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4dda3ce9-3840-463b-87f1-237a8e5e932d.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/0e2557ff-7e5a-47f2-a443-d2efc832c1a6.mp4',title:'He denied his own baby under oath. She was waiting for it.',len:'2:00'},
      {file:'the-prenup-4',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/0cd82bea-c76e-4b91-b7e4-3775d3e70b02.jpg',title:'Thirty Days',len:'2:00'},
      {file:'the-prenup-5',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/dd49411b-9c00-496c-8460-a0dc9ffc1c66.jpg',title:'The Toast',len:'2:00'},
      {file:'the-prenup-6',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e8cb6d7f-f43b-42b0-8e2f-36c37e5232fd.jpg',title:'Page Nine',len:'2:00',isNew:true}]},
    {id:'married-by-midnight',title:'Married by Midnight',rank:19,
     tags:['Hidden billionaire','Contract marriage','Betrayal'],
     hook:'His bride left with his best man. He had until midnight to marry someone else.',
     log:'Tow truck driver Wyatt Garrity waits outside the wedding chapel with flowers, and his bride Lacey shows up on time, holding hands with his best man and cousin Colton. What Lacey doesn\'t know: Wyatt shares his name with six hundred Garrity truck stops for a reason. He is the heir, and his grandfather\'s will says he must be married by his thirty-fifth birthday. That is today. At midnight everything goes to Colton. At the next counter, waitress Josie Tate learns she will lose her little brother unless she proves a stable home by Monday. A contract marriage with three rules on a diner order pad, a washer for a wedding ring, and one rule he is already breaking: no lies.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c6d01226-3311-4ef1-a7f1-5c2ebeec1f9f.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9aa9aaf4-67ed-4a43-a885-9ed3e5a7b31a.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/712bec03-3b07-42fb-b3ba-b929ab1544e3.jpg',
     eps:[
      {file:'married-by-midnight-1',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/712bec03-3b07-42fb-b3ba-b929ab1544e3.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/1c4e1ede-2a42-446f-aef3-0e75d8a02b29.mp4',title:'His bride walked in holding his best man\'s hand. "You brought the rings, right?"',len:'2:00'},
      {file:'married-by-midnight-2',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b48fac2e-4196-4b9e-9608-f1e55547e748.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f4110f5f-fb03-412f-a8df-ca2a0e066c3c.mp4',title:'"You need a home by Monday. I need a wife by midnight."',len:'2:00'},
      {file:'married-by-midnight-3',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e6a6e653-7bea-4228-823e-e461f0c6be38.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ab898b99-0bb4-4f37-9f84-9b788bb39aa1.mp4',title:'"Not you, Colton." Grandma just named the real heir.',len:'2:00'},
      {file:'married-by-midnight-4',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/89a4f87e-eb72-4701-9740-ee354015b812.jpg',title:'Ten Minutes',len:'2:00'},
      {file:'married-by-midnight-5',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/1ef53478-464d-41b6-99e6-ebe837dd5cae.jpg',title:'Exhibit A',len:'2:00'},
      {file:'married-by-midnight-6',date:'2026-12-22',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/01233019-1ad7-4085-9c17-b922c504d7cd.jpg',title:'Rule Number Two',len:'2:00',isNew:true}]},
    {id:'just-a-cook',title:'Just a Cook',rank:20,
     tags:['Hidden billionaire','Soldier','Betrayal'],
     hook:'She called him "just a cook." He owns the whole town.',
     log:'For twelve years Jack Reardon cooked for soldiers, and that is all his wife Megan thinks he is. On Christmas Eve he comes home early and finds his best friend Rhett carving the turkey at the head of his table, wearing Jack\'s grandfather\'s watch, while Megan slides the divorce papers across. What nobody in town knows: Reardon is his mother\'s maiden name. Jack is the only son of Walter Ashcombe, founder of Ashcombe Industries, the plant the whole town works for, and on January first all of it becomes his. Rhett is counting on the Ashcombe Foundation to back him at its New Year\'s Eve gala, where the new chairman will be revealed. A story of a hidden heir, a wife and a best friend who betrayed him, a soldier\'s widow and the best pancakes in the Army.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/49c17cf3-9190-47cd-88c5-0e7c92f9d4c1.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/2763aac8-22d0-4d3d-8c41-b3c02d360f84.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b1dd7c8f-47ad-439b-9f04-1a1d19e9a7c7.jpg',
     eps:[
      {file:'just-a-cook-1',date:'2026-12-21',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b1dd7c8f-47ad-439b-9f04-1a1d19e9a7c7.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8fabfb11-1506-4374-9fd9-5dd5fc6167b5.mp4',title:'He came home for Christmas. His best friend was carving his turkey.',len:'2:00'},
      {file:'just-a-cook-2',date:'2026-12-21',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/76286bfa-1645-4532-ab42-fb78b8da0928.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/53e88a06-c673-423d-ae11-035184d92f0d.mp4',title:'He made him wash trucks. One phone call later.',len:'2:00'},
      {file:'just-a-cook-3',date:'2026-12-21',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/409c45d4-d97b-47fc-9a49-27e70386bd0a.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3a60dab3-6f05-4386-af73-a218b2e4deb8.mp4',title:'"The new chairman is in this room."',len:'2:00'},
      {file:'just-a-cook-4',date:'2026-12-21',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e53cbe9f-ea38-44de-9dff-05f9ca5b9f21.jpg',title:'The cook walked out. The room stood up.',len:'2:00'},
      {file:'just-a-cook-5',date:'2026-12-21',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cad4f042-f233-4d70-b19f-ef9614876b84.jpg',title:'"I want half." She signed this twelve years ago.',len:'2:00'},
      {file:'just-a-cook-6',date:'2026-12-21',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/081cdf5d-faeb-468f-a9a2-bf82885f36ec.jpg',title:'"My dad makes the best pancakes in the Army."',len:'2:00',isNew:true}]},
    {id:'the-engraving',title:'The Engraving',rank:21,story:true,
     tags:['Christmas','Hidden billionaire','Betrayal'],
     hook:'His girlfriend got engaged to his best friend with the ring he made for her.',
     log:'For twelve years Owen Carrick has worked the repair counter at Ardmoor & Sons on Fifth Avenue, and for two years he has spent his nights making a ring for his girlfriend Savannah. On December 23rd she walks into the store holding the hand of his best friend Jace, the sales chief Owen got hired, and asks Owen to polish the engagement ring Jace claims he designed. It is Owen\'s own ring, engraved "Always, O." Nobody knows that the founder, Abraham Ardmoor, was Owen\'s grandfather, or that his will was read that morning. All eleven stores now belong to the man behind the repair bench, and on Christmas Eve the new owner will be named at the company gala. A Christmas story of a hidden heir, a betrayal by the two people closest to him and a quiet love that starts at the engraving bench.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9b201900-f465-4803-8722-2f2a2ef830f8.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ad68c6ec-a8e9-4d03-b285-277789dda28c.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/151c9401-0876-4078-82f5-b70d7cacb947.jpg',
     eps:[
      {file:'the-engraving-1',date:'2026-12-20',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/151c9401-0876-4078-82f5-b70d7cacb947.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cfdf2735-bdc4-4b30-9637-f1274b5a12aa.mp4',title:'She bought an engagement ring with his best friend. At his counter.',len:'2:00'},
      {file:'the-engraving-2',date:'2026-12-20',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/73aee928-043a-488e-a06a-fe434e525ff2.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e09bb487-dcb4-4942-8521-e536212de21c.mp4',title:'Fired on Christmas Eve. "O for Ours."',len:'2:00'},
      {file:'the-engraving-3',date:'2026-12-20',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f592c156-da37-4734-aafa-d9bb71e2f17f.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e7b731d4-2ea2-4f44-9149-3425bd28f5fd.mp4',title:'"The new owner is in this room."',len:'1:36'},
      {file:'the-engraving-4',date:'2026-12-20',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f469a13b-6883-4a64-add7-6b36d7ac8f6c.jpg',title:'He read the engraving out loud.',len:'2:00'},
      {file:'the-engraving-5',date:'2026-12-20',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f25b0360-e1cd-4793-a87c-a815c11732c1.jpg',title:'They called the police on Christmas morning.',len:'2:00'},
      {file:'the-engraving-6',date:'2026-12-20',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/53773dd7-a5b3-474d-99c6-a834393de407.jpg',title:'"Someone who fixes things."',len:'2:00',isNew:true}]},
    {id:'the-santa-suit',title:'The Santa Suit',rank:22,
     tags:['Christmas','Hidden billionaire','Betrayal'],
     hook:'They humiliated the store Santa. He owns the store.',
     log:'Every December, the owner of the Thorne & Lake department stores secretly sits in the Santa chair, like his father did. This year the floor manager Blake rips off his beard in front of the kids: "You smell like a park bench." Only June, the gift wrapper, stands up for him. Then a $40,000 necklace turns up in her bag. Her fiancé fires her, her best friend is wearing her grandmother\'s ring, and on Christmas Eve she is arrested. They have no idea who was sitting in that chair.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/585f38b3-d41f-4991-95d5-b64ce0d8691e.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b36b9cf3-4dc5-4965-a869-1fcfefc25ab6.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/00eb7064-5b88-4f4b-ac90-72c339f298db.jpg',
     eps:[
      {file:'the-santa-suit-1',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/00eb7064-5b88-4f4b-ac90-72c339f298db.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/7c5a1ca4-f74a-4b9d-bcce-261fea4e3618.mp4',title:'He pulled Santa\'s beard in front of the kids. Santa owns the store.',len:'2:00'},
      {file:'the-santa-suit-2',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b5b6416d-edbb-4241-8d80-1e98288bef71.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/15979706-d3cf-4bd5-9912-08d302ede51f.mp4',title:'They framed her at Christmas. Her best friend wore her grandma\'s ring.',len:'2:00'},
      {file:'the-santa-suit-3',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a366b042-dd80-4ed8-aa28-4415fb50576d.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f4ece353-af84-4b57-8a39-f07d95bf8fc8.mp4',title:'They had her arrested on Christmas Eve. They have no idea who\'s watching.',len:'2:00'},
      {file:'the-santa-suit-4',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/7bd406cb-0977-4f53-ba34-46a0bb80c339.jpg',title:'Her bail was paid. The officer said: "Guy said... Santa."',len:'2:00'},
      {file:'the-santa-suit-5',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/51cc77ed-db43-482f-886e-632477d8f35b.jpg',title:'"Who let the thief in?" Then the owner walked on stage.',len:'2:00'},
      {file:'the-santa-suit-6',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/22819887-1d8f-49c5-acf0-60937999a13c.jpg',title:'Who sat in that chair (Finale)',len:'2:00',isNew:true}]},
    {id:'last-chair',title:'Last Chair',rank:23,
     tags:['Hidden billionaire','Winter','Betrayal'],
     hook:'She said yes to his boss while he shoveled the snow. He owns the mountain.',
     log:'For twelve winters Wes Dalton has driven the snowcat at night on Ravenrock Mountain. When the resort went bankrupt, he quietly bought it through a trust and saved 400 jobs. Nobody knows. At the Christmas party, general manager Chase proposes to Wes\'s girlfriend Kayla while Wes shovels the terrace, and Wes\'s own brother films it. Only Hannah, the night cook who brings him coffee at 4 a.m., stays kind. Then the lift Wes warned about breaks down, and Chase needs someone to blame. On New Year\'s Eve, the owner is coming to the gala.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/bd7cf598-cef9-4fab-855f-e8f9a9ae239f.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5f203440-491d-4852-8c88-d438b1b5adf6.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/10a09e25-385c-45b6-8540-fa29709b4f2d.jpg',
     eps:[
      {file:'last-chair-1',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/10a09e25-385c-45b6-8540-fa29709b4f2d.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4aa22368-0b8b-4d07-9495-5bd54137a02b.mp4',title:'He shoveled snow while she said yes to his boss. He owns the mountain.',len:'2:00'},
      {file:'last-chair-2',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5abee0b4-802c-47f6-b58c-81e86779b41f.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/36abb7f8-21b5-4f23-8762-b1a1e03359b1.mp4',title:'He warned them twice about the lift. They laughed.',len:'2:00'},
      {file:'last-chair-3',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/7a781fce-c043-4b54-9616-02a80d42386f.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cdee0d58-dd53-4c6e-a0f7-2c4fc779ebd6.mp4',title:'He saved everyone on the lift. Then his brother lied to the police.',len:'2:00'},
      {file:'last-chair-4',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/83550a28-c1c2-45dc-9e0c-f23253898b62.jpg',title:'His bail was paid at 4 a.m. She was waiting in the snow.',len:'2:00'},
      {file:'last-chair-5',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/66bff7c6-cec7-4178-a9c3-d92b4618a9ab.jpg',title:'"Security! It\'s the plow guy." Then the countdown started.',len:'2:00'},
      {file:'last-chair-6',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4a76e48f-ff96-4178-81b2-e35f270076e0.jpg',title:'Last chair or first chair? (Finale)',len:'2:00',isNew:true}]},
    {id:'the-ladder',title:'The Ladder',rank:24,
     tags:['Christmas','Hidden billionaire','Betrayal'],
     hook:'She laughed at the fireman with the ring. His father invented the ladder.',
     log:'Firefighter Luke Kessler climbs the ladder to rescue a kitten from the Christmas tree and calls down: "Saved a cat. Now I\'m gonna propose to my future wife." Below him waits the cat\'s owner, a young homeless woman named Hannah. Then his girlfriend arrives with her mother, and before he can show his ring she shows hers: from Chase, a manager at Kessler Fire Industries, who pulls up in a red flame-painted Lamborghini. Nobody knows that Luke\'s father invented the aerial ladder he was just standing on. Luke owns the company, and Chase is about to be named its CEO. A winter story of a hidden billionaire, a betrayal in the snow and a love that started in a fire.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/77eb5969-66a5-44dc-b0d0-5234020efc4d.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a968269b-8ab2-48a0-8430-3c65aea0153f.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d4caac6c-d336-455d-835c-14173a173e08.jpg',
     eps:[
      {file:'the-ladder-1',date:'2026-12-19',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d4caac6c-d336-455d-835c-14173a173e08.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ed82e7df-084b-4d21-aa0c-e0edb1c46df7.mp4',title:'He proposed in the snow. She showed him her new ring.',len:'2:00'},
      {file:'the-ladder-2',date:'2026-12-19',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a927a845-4954-41b4-ad46-9ea73ae03bc0.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d9748d84-ebfd-4f5c-b398-8db822d79ab9.mp4',title:'She was homeless. Then she recognized his voice.',len:'2:00'},
      {file:'the-ladder-3',date:'2026-12-19',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/193f1fa7-67c0-4b3a-9715-4ef2698d50c4.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/91ca5c7d-28b3-4418-840f-e51b886a00c3.mp4',title:'"He brought the beggar." Then the chairwoman took the mic.',len:'2:00'},
      {file:'the-ladder-4',date:'2026-12-19',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f681ee82-74f0-4b00-8a2e-8846fe08a346.jpg',title:'His father invented the ladder.',len:'2:00'},
      {file:'the-ladder-5',date:'2026-12-19',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/6f765219-4191-4405-a10b-dbd2328d18b2.jpg',title:'They planted a ring on her. The cat saw everything.',len:'2:00'},
      {file:'the-ladder-6',date:'2026-12-19',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c1cb7bd5-8dbc-49cf-b8a8-2a0591cafce4.jpg',title:'"I was talking to the wrong woman."',len:'2:00',isNew:true}]},
    {id:'the-coat-check',title:'The Coat Check',rank:26,
     tags:['New Year','Hidden billionaire','Second chance romance'],
     hook:'They dumped her purse in front of 300 guests and called her a thief. She owns the theater.',
     log:'Since 1974 Margaret "Maggie" Ellery has taken the coats at the Ellery Theatre in Manhattan. The theater carries her name, but nobody in the building knows why: her late husband left it to her, she holds it through a trust and still works the coat check where they met. The new director, Preston Vail, wants to sell the house behind the trust\'s back to an investor who plans to turn it into a nightclub. At the New Year\'s Eve gala the investor\'s diamond bracelet goes missing, and Preston points at the old coat check lady. Only Henry, the pianist in the foyer who brings her tea every night, stands by her. A New Year\'s story of hidden wealth, a public accusation and karma at midnight.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/50d5f38b-96c8-4d01-b49c-d7e6119b2a07.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e43bc39f-b83f-47f6-ba8d-13f71ad814ef.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3e032c57-2bef-48b4-affd-a5fae9838f6a.jpg',
     eps:[
      {file:'the-coat-check-1',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3e032c57-2bef-48b4-affd-a5fae9838f6a.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a834d6d2-4297-4130-ad91-92c2987740ab.mp4',title:'They searched the old coat check lady. She owns the theater.',len:'2:00'},
      {file:'the-coat-check-2',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d40b8af8-d7d1-40ca-92cd-1ee39d2ccfb0.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a0ab9985-2dae-4a8c-aedf-87de042b1c5e.mp4',title:'"You\'re furniture, Margaret." He didn\'t know she owned the theater.',len:'2:00'},
      {file:'the-coat-check-3',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3d1a2084-8682-4c32-9525-4123864172c7.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/208e88c4-c029-4cc4-96ba-f4ab4e57bfd8.mp4',title:'They marched her out at 11 PM. Midnight is hers.',len:'2:00'},
      {file:'the-coat-check-4',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/749f8bc4-13f8-4453-95fd-e28259325a0a.jpg',title:'She kept the dress for 52 years.',len:'2:00'},
      {file:'the-coat-check-5',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ac03c4b7-8cc7-48e0-b18c-7ae2fded0660.jpg',title:'They laughed at her. Then the clock hit midnight.',len:'2:00'},
      {file:'the-coat-check-6',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/fc003121-8363-4d8b-9723-f86871af33b7.jpg',title:'She owned it all along. Tonight she chose love.',len:'2:00',isNew:true}]},
    {id:'the-emergency-date',title:'The Emergency Date',rank:27,
     tags:['Hidden billionaire','Romance','Betrayal'],
     hook:'She took the homeless man home. He owns the company.',
     log:'The day Grace expects a proposal, she finds out her boyfriend has been cheating on her with her sister for years. Her only ally is the bearded stranger security just threw out of the bank. She brings him to the company ball as her emergency date. Nobody knows he owns the company.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/aa9e4952-fa85-49ae-b1f4-cc6c7c2bcec7.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/fd407b06-404f-4380-ab22-58dc13ce546b.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d62348de-9102-4312-802e-18eaada6c739.jpg',
     eps:[
      {file:'the-emergency-date-1',date:'2026-12-12',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d62348de-9102-4312-802e-18eaada6c739.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/2962ef63-0d09-4051-90fa-36d31ff90453.mp4',title:'She thought he\'d propose today. He brought her sister.',len:'2:02'},
      {file:'the-emergency-date-2',date:'2026-12-12',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b726dff5-1347-40b6-b07e-dd8f61d2c537.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b213b204-015b-4cbe-a1cc-c8c8fcc711ab.mp4',title:'She took the homeless man home. After a shave, she couldn\'t look away.',len:'2:04'},
      {file:'the-emergency-date-3',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/65cfefa6-c743-4105-93cb-be19b7782be1.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/35d0b005-34ff-4832-837e-54448865ad04.mp4',title:'He handed her the mic to humiliate her. She exposed him instead.',len:'2:05'},
      {file:'the-emergency-date-4',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/1d47c491-c9eb-4d8f-8dda-d73a17a83ac0.jpg',title:'Her mother called him a beggar. "If he goes, I go."',len:'2:05'},
      {file:'the-emergency-date-5',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/7a25c012-7c8a-43f1-b6a1-143b43ac38da.jpg',title:'They laughed at her "homeless" date. Then he took the stage.',len:'1:52'},
      {file:'the-emergency-date-6',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/745f98d0-8f3c-4621-a6b8-f1b544f11bbf.jpg',title:'She paid back the billionaire. In coins.',len:'1:54',isNew:true}]},
    {id:'the-tree-guy',title:'The Tree Guy',rank:25,
     tags:['Christmas','Hidden billionaire','Family'],
     hook:'His son introduced him as "the tree guy" and tipped him twenty dollars. He owns the whole block.',
     log:'Since 1979 Amos Lindgren has sold Christmas trees on the same Manhattan street corner. With the money from those trees he bought the first building, and today a family trust in his name owns the whole block. Nobody knows, not even his son Craig, who is ashamed of his poor old father. Craig works for the developer who needs exactly that corner for a luxury tower. When Amos carries a tree up to his son\'s penthouse a week before Christmas, with the deed to the building in his coat pocket as a gift, Craig introduces him to his guests as "the tree guy." Only Nell, the night nurse who brings him coffee every morning, sees who he really is. A Christmas story of a hidden billionaire, family betrayal and karma.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a0cf285e-c359-4d16-b41b-b71dc8ca3c26.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9aa6a186-c5c6-403e-b543-ef5fb0ed3a01.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/131de386-a81d-4ae0-874a-6520370033b9.jpg',
     eps:[
      {file:'the-tree-guy-1',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/131de386-a81d-4ae0-874a-6520370033b9.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9c23413c-d36d-4b85-a05d-31c7e68174f8.mp4',title:'His son called him "the tree guy." He owns the building.',len:'2:00'},
      {file:'the-tree-guy-2',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/011dbca8-1228-41c7-929a-707178d6c304.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/aee0b454-95b6-4f66-80dd-fa3de776dffa.mp4',title:'His son handed him a power of attorney. The night nurse read it.',len:'2:00'},
      {file:'the-tree-guy-3',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/20d24be6-0b1a-4576-8b8a-a01fa493f202.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/1a587780-917a-455e-bcdb-11629035997a.mp4',title:'They bulldozed his Christmas trees. He owns the land.',len:'2:00'},
      {file:'the-tree-guy-4',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/eb78de38-64e9-4346-87f2-14754976984b.jpg',title:'They missed one tree.',len:'2:00'},
      {file:'the-tree-guy-5',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/91c3ce89-0a23-48e3-b81c-9cf99db09d8d.jpg',title:'They called security on the tree guy. He owns the land.',len:'2:00'},
      {file:'the-tree-guy-6',date:'2026-12-17',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8b9f5b41-e720-45ab-b4d4-0a56ee91d035.jpg',title:'His son wanted the deed. He got a job on the lot.',len:'2:00',isNew:true}]},
    {id:'the-shoe-shine',title:'The Shoe Shine',rank:28,
     tags:['Hidden billionaire','Cinderella','Betrayal'],
     hook:'He kicked the shoe shiner\'s box and told him to lick the polish off. The shoe shiner owns the station.',
     log:'Every January a bearded shoe shiner kneels in the hall of the Linden Grand Terminal, on the spot where he shined shoes as a twelve-year-old boy. Nobody knows that Adrian Kell now owns the station, the tower above it and the company inside. When Lucy\'s fiancé kicks his box across the marble, she is the only one who kneels down to help. An hour later she loses everything: her fiancé gives her ring to her stepsister, fires her in front of the whole hall, and her stepmother throws her out of her late father\'s house. Only the shoe shiner stays. A Cinderella story of betrayal, karma and a hidden billionaire.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3a728602-6949-4eb3-a0c0-310aed6e534f.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8e73c36a-99e1-4e34-a8e4-0a07ab3565fa.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f846e706-b31c-47ab-9ab5-63e8e188c3ff.jpg',
     eps:[
      {file:'the-shoe-shine-1',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f846e706-b31c-47ab-9ab5-63e8e188c3ff.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/75e588df-6c93-480d-95d1-017b03ee828b.mp4',title:'He kicked the shoe shiner\'s box. The shoe shiner owns the station.',len:'2:00'},
      {file:'the-shoe-shine-2',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a230ca16-1782-4b0f-b655-f0d66a53c007.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e4620d84-3848-4899-9d66-2f279db78323.mp4',title:'Her stepmother threw her out in the snow. The shoe shiner took her in.',len:'2:00'},
      {file:'the-shoe-shine-3',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/80b17161-7598-48c0-94c2-883c1fce02a1.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3a593dd0-614e-460e-a844-f4cb2995b36d.mp4',title:'He made her date shine his shoes. At his own gala.',len:'2:00'},
      {file:'the-shoe-shine-4',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d015db4e-8736-4106-a6c3-a2f8facfd2d5.jpg',title:'She lost her shoe at midnight. He brought it back.',len:'2:00'},
      {file:'the-shoe-shine-5',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/14d6630e-d17d-4e47-b003-afe772625615.jpg',title:'The shoe shiner owns the building. Tonight he shows his face.',len:'2:00'},
      {file:'the-shoe-shine-6',date:'2026-12-16',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f0d4a9ce-de91-431a-bc2f-7604de6ce5de.jpg',title:'"Shine, miss?" (Finale)',len:'2:00',isNew:true}]},
    {id:'the-homecoming',title:'The Homecoming',rank:29,
     tags:['Hidden billionaire','Soldier','Betrayal'],
     hook:'He came home to propose. She was already wearing another man\'s ring.',
     log:'After four years overseas, Staff Sergeant Cole Harlan lands with a ring in his pocket. At the airport his girlfriend already wears someone else\'s, from the rich new boyfriend her mother picked. "Bye, loser." What none of them know: everything the new boyfriend shows off belongs to Cole\'s company.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/55e0e079-d1eb-4061-95c5-82b8670a27a9.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4e086288-107d-4e37-a981-78f08b1e95db.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/acde1875-31af-451e-9075-e129ff966935.jpg',
     eps:[
      {file:'the-homecoming-1',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/acde1875-31af-451e-9075-e129ff966935.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/54868024-86b9-447d-9778-b31ee192d8cc.mp4',title:'He came home to propose. She was already wearing another man\'s ring.',len:'2:04'},
      {file:'the-homecoming-2',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/6c8ea937-c3ea-4c04-90d1-1b3dfc654a59.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f5ad996e-d19b-467f-a7ba-2ac22d9c3dd6.mp4',title:'She served him leftovers. He owns her boyfriend\'s company.',len:'2:03'},
      {file:'the-homecoming-3',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/22f614db-153b-4674-ac0a-fa13b70999b5.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/1325e5cd-3c06-4203-85c5-70dae9e01f46.mp4',title:'He fired a veteran two years before his pension. The new guy owns the company.',len:'2:04'},
      {file:'the-homecoming-4',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d65b1e13-76d5-4324-837a-fb0e9aa9d956.jpg',title:'They made him serve at her engagement party. Then the CEO saluted the waiter.',len:'2:07'},
      {file:'the-homecoming-5',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e91cb3ca-1fcd-4012-9add-e37b190c418e.jpg',title:'She knelt and begged him to propose. He closed the ring box.',len:'2:05'},
      {file:'the-homecoming-6',date:'2026-12-13',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/90976c8a-a53f-418a-962a-2b408e47c693.jpg',title:'She showed up in white and cried. "Bye, Ashley." (Finale)',len:'2:05',isNew:true}]},
    {id:'the-name-tag',title:'The Name Tag',rank:30,
     tags:['Undercover boss','Workplace','Karma'],
     hook:'He tore off the new guy\'s name tag and wrote JOS\u00c9. The new guy owns the company.',
     log:'On his first day in the warehouse of Calloway Market Store 114, manager Rick Dolan rips the name tag off the new stock worker and scrawls "JOS\u00c9" on a fresh one: "Easier to remember." What Rick doesn\'t know: the new guy is Mateo Reyes, CEO and majority owner of all 1,900 stores, working undercover because of an anonymous letter. The only one who helps him is Abby, the night-shift cashier. What Mateo doesn\'t know: Abby wrote the letter.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e853533f-176a-43b0-a12e-82255b11dc53.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/28f5fc41-d4c8-4d07-adf7-07e8d4acdd5b.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f2184f96-133c-4f47-8089-a1c9687f3e68.jpg',
     eps:[
      {file:'the-name-tag-1',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/f2184f96-133c-4f47-8089-a1c9687f3e68.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d008a281-159b-42e5-bd81-9bf2d44a391c.mp4',title:'He tore off my name tag and wrote JOS\u00c9. He didn\'t know I own the store.',len:'1:36'},
      {file:'the-name-tag-2',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/96977f69-cfc6-4e28-9c53-7d8042141a05.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4f19fcd3-3b90-4c1e-a964-379225581724.mp4',title:'The cashier who helped me wrote a letter to the CEO. To me.',len:'2:00'},
      {file:'the-name-tag-3',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/95782ffe-c951-4f03-8bc4-0f7ecca79dc8.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c288fbe5-f8ef-4cb9-aaaa-cf0abc9a6cc3.mp4',title:'They fired us both. The CEO visits at nine.',len:'2:00'},
      {file:'the-name-tag-4',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/e907484d-1c9f-4a7f-bc3f-dfbedd270fea.jpg',title:'Fourteen complaints. All buried by the boss\'s brother-in-law.',len:'1:56'},
      {file:'the-name-tag-5',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/99780730-f568-4fb1-9755-116aacbc4951.jpg',title:'"Please welcome... Mateo Reyes." The man with the JOS\u00c9 tag stood up.',len:'2:00'},
      {file:'the-name-tag-6',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4613faad-519e-4f38-8485-d3d69527d4e4.jpg',title:'Everyone got their real name back. (Finale)',len:'2:00',isNew:true}]},
    {id:'the-red-dress',title:'The Red Dress',rank:31,
     tags:['Mafia','Revenge','Secret identity'],
     hook:'She crashed her ex\'s wedding in red. In her family, that means war.',
     log:'Six months after Sofia caught her fianc\u00e9 Dante kissing his secretary, she walks into his wedding in a blood-red dress and throws a glass of water in his face. What she doesn\'t know: Dante runs a crime family and broke her heart to save her life. What he doesn\'t know: Sofia is the runaway heiress of the rival family, and she just declared war.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8dbd3d26-10e2-4222-bfcb-c570d8516498.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/08dc29fe-078c-473e-9fc9-9c001c23fc87.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9e80df74-1129-4555-a4be-c9ade61fbd1b.jpg',
     eps:[
      {file:'the-red-dress-1',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9e80df74-1129-4555-a4be-c9ade61fbd1b.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/435b9e2c-0504-49bd-b282-5ad06278c82f.mp4',title:'She crashed her ex\'s wedding. In red.',len:'2:04'},
      {file:'the-red-dress-2',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/af9dad97-b8df-4105-b48d-e52d8765234d.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/324960ce-2ca6-4323-be01-9daa3adae692.mp4',title:'She thought he cheated. He was saving her life.',len:'2:05'},
      {file:'the-red-dress-3',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/cc23564e-f41f-4ca5-958e-7c1566b646cc.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/0a493aae-2baa-4429-896c-f7d5f3e704e3.mp4',title:'Her ex thought she was a florist. She\'s a mafia heiress.',len:'2:05'},
      {file:'the-red-dress-4',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a61d0aaf-7b49-4286-9926-c33c81f1aea3.jpg',title:'She came to kill him. Someone came to kill them both.',len:'2:05'},
      {file:'the-red-dress-5',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c63cb5c6-ef76-4ce9-8036-65dd15fa6084.jpg',title:'She caught the bodyguard bride. Then she faked her own death.',len:'2:05'},
      {file:'the-red-dress-6',date:'2026-12-14',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/0847c54e-d8e6-4fc0-84d7-2d64652610d0.jpg',title:'The traitor crowned himself. Then every gun turned on him. (Finale)',len:'2:05',isNew:true}]},
    {id:'the-last-signature',title:'The Last Signature',rank:32,
     tags:['Divorce','Revenge','Betrayal'],
     hook:'He brought his pregnant mistress and five guards to the divorce. She just smiled.',
     log:'On the day of her divorce, Eleanor Vossler sits in her husband\'s 40th-floor boardroom. Next to Preston: his heavily pregnant mistress Vanessa, and their younger daughter Lily. "Twenty years, Eleanor. You\'ll walk out of here with nothing." Five guards march in, in case she makes a scene. Eleanor signs first. And smiles. What Preston doesn\'t know: Vanessa isn\'t pregnant. Eleanor hired her three years ago.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/07cd8232-5ee5-488d-bc73-e8e8bc444657.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c3def3bd-6fd3-4641-bcda-e6ed0dc32e2b.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8ce6efe7-7fcb-4fa8-9273-1ec7115f433e.jpg',
     eps:[
      {file:'the-last-signature-1',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8ce6efe7-7fcb-4fa8-9273-1ec7115f433e.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5e4c5863-f7fb-48c8-a8d7-2ce789247e42.mp4',title:'He brought his pregnant mistress and 5 guards to the divorce. She just smiled.',len:'2:00'},
      {file:'the-last-signature-2',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/18f808b6-bffd-4e5b-a0f5-25267c61e58d.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c81443a3-deeb-4539-95ad-107edea01ecf.mp4',title:'His mistress said "It\'s a boy." Then she took off the belly.',len:'2:00'},
      {file:'the-last-signature-3',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/6678fd2a-f75d-499d-88d6-04c5463687d4.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3f1a100d-876b-4f1f-89d1-b93c71bd4fdf.mp4',title:'The wife hired his mistress. Three years ago.',len:'2:00'},
      {file:'the-last-signature-4',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/a9d666c1-ea2d-422c-95fa-e18f53cbff4b.jpg',title:'"If you love me, sign." He locked his mistress in with the papers.',len:'2:00'},
      {file:'the-last-signature-5',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4197070c-183e-44ed-a6a4-64709a353d2d.jpg',title:'He signed the last page. Then the lawyer read page twelve.',len:'1:36'},
      {file:'the-last-signature-6',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4ceab6a4-658c-4ee8-a940-31c054a90864.jpg',title:'"Happy divorce, darling." (Finale)',len:'2:00',isNew:true}]},
    {id:'ask-me-in',title:'Ask Me In',rank:33,
     tags:['Romance','Supernatural','Secret identity'],
     hook:'She cooked for three hours. He said "No garlic." The castle knew why.',
     log:'Nora cooked for three hours: garlic pasta, garlic bread, aioli. Adrian pushes the plate away: "I told you. No garlic." He sleeps all day behind blackout curtains and plays a video game all night. Their therapist sends them to an old castle hotel. "Old castles bring out the truth." The butler bows to Adrian: "Welcome home, my l—" Before dinner, Adrian is gone. In the portrait gallery hangs a painting from 1794 with his face. Next to it, under a black cloth: a woman who looks exactly like Nora.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/6b13b378-e47b-4e45-bd8e-7e6925588c58.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/02c86fdd-54e3-47dd-a776-e851ad212667.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/61fe250a-3c13-4f50-a27a-a316f6460485.jpg',
     eps:[
      {file:'ask-me-in-1',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/61fe250a-3c13-4f50-a27a-a316f6460485.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/3b087774-6b6e-4133-954f-d09d5258f5b2.mp4',title:'She cooked for 3 hours. He said "No garlic." Then she found out why.',len:'2:00'},
      {file:'ask-me-in-2',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b459d372-ef69-4125-8aab-974ed93910a4.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/438ce374-c553-4cc4-8c43-b6f311e1fcfa.mp4',title:'The butler said "Welcome home." He swore he\'d never been there.',len:'2:00'},
      {file:'ask-me-in-3',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/b41b997f-877d-4606-a8e1-f827394a93d1.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/9b73554a-e170-4a00-b91c-890094c837e8.mp4',title:'A painting from 1794 had her boyfriend\'s face. The next one had hers.',len:'2:00'},
      {file:'ask-me-in-4',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/673cdb8f-451d-4e40-97be-827bc014c2ce.jpg',title:'The attic was closed after dark. He was waiting up there.',len:'2:00'},
      {file:'ask-me-in-5',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/7aab0b40-1292-4179-b887-8af049c427de.jpg',title:'"He cannot come in. Not unless you ask him."',len:'2:00'},
      {file:'ask-me-in-6',date:'2026-12-15',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/4f332566-7923-477d-90a5-fd1ac2590a5d.jpg',title:'"Ask me in." (Finale)',len:'2:00',isNew:true}]},
    {id:'the-new-cleaner',title:'The New Cleaner',rank:34,
     tags:['Hidden identity','Revenge','Office'],
     hook:'They mocked the cleaner. She owns the company.',
     log:'On her first day, the new cleaner gets kicked, mocked and told she\'s "done by lunch" by people who have no idea she just bought the company.',
     loop:'loop-cleaner',cover:'cleaner1',
     eps:[
      {file:'the-new-cleaner-1',date:'2026-11-10',poster:'cleaner1',title:'They humiliated the cleaner. She owns the company.',len:'2:04'},
      {file:'the-new-cleaner-2',date:'2026-11-11',poster:'cleaner2',title:'She fired him with one sentence: "You\'re done by lunch."',len:'1:17'},
      {file:'the-new-cleaner-3',date:'2026-11-12',poster:'cleaner3',title:'He offered half what she paid. She said one word.',len:'1:15'}]},
    {id:'the-anniversary',title:'The Anniversary',rank:35,
     tags:['Betrayal','Divorce','Karma'],
     hook:'Divorce papers at dinner. Then his card got declined.',
     log:'On their 15th anniversary he hands his wife divorce papers in front of the whole restaurant. He keeps the house and the accounts. Or so he thinks.',
     loop:'loop-anniv',cover:'anniv1',
     eps:[
      {file:'the-anniversary-1',date:'2026-11-10',poster:'anniv1',title:'Divorce papers at dinner. Then his card got declined.',len:'2:05'}]},
    {id:'the-worn-jacket',title:'The Worn Jacket',rank:36,
     tags:['Hidden millionaire','Respect','Karma'],
     hook:'They mocked his old jacket. He owns the whole dealership.',
     log:'A 71-year-old man in a worn work jacket walks into a luxury car dealership to buy his granddaughter a car. They show him the door. Then the regional director walks in.',
     loop:'loop-jacket',cover:'jacket1',
     eps:[
      {file:'the-worn-jacket-1',date:'2026-11-12',poster:'jacket1',title:'They mocked his old jacket. He owns the whole dealership.',len:'1:48'}]},
    {id:'written-off',title:'Written Off',rank:37,
     tags:['Ageism','Hidden investor','Karma'],
     hook:'They shredded his resume. He was the investor.',
     log:'A 67-year-old engineer applies for a job at a young tech startup. They ask if he knows what an app is and feed his resume into the shredder. Then the CEO walks in: "Mr. Ambler! You\'re early."',
     loop:'loop-written',cover:'written1',
     eps:[
      {file:'written-off-1',date:'2026-11-14',poster:'written1',title:'They shredded his resume. He was the investor.',len:'1:37'}]},
    {id:'sisters-at-the-stove',title:'Sisters at the Stove',rank:38,
     tags:['Family secrets','Sisters','Inheritance'],
     hook:'She stayed 12 years. Her sister got famous on her soup.',
     log:'The night of their mother\'s funeral, a famous TV chef comes home to South Philly to sell the family restaurant. Her older sister never left the kitchen. Then she hands her a spoon of soup: "That\'s my handwriting. I was sixteen."',
     loop:'loop-sisters',cover:'sisters1',
     eps:[
      {file:'sisters-at-the-stove-1',date:'2026-11-16',poster:'sisters1',title:'She stayed 12 years. Her sister got famous on her soup.',len:'1:53'}]},
    {id:'the-wedding-bill',title:'The Wedding Bill',rank:39,
     tags:['Family','Wedding','Karma'],
     hook:'She seated the groom\'s mother by the kitchen. Then the bill came.',
     log:'At her son\'s wedding, Rosa, a widowed seamstress, is seated by the kitchen door and mocked for her homemade dress. Then the bride\'s father, who promised "tonight is on me", learns that every card has been declined.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/d13514a3-0783-4beb-910f-9c42d691f1c4.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/ff37ae0d-8f29-4277-a9b4-2f85e2a2b857.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5f650bde-1ac6-4a98-bb99-45698fd6aaae.jpg',
     eps:[
      {file:'the-wedding-bill-1',date:'2026-12-04',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5f650bde-1ac6-4a98-bb99-45698fd6aaae.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/c7aa4748-b95e-434b-8114-3c107f7d775d.mp4',title:'She seated the groom\'s mother by the kitchen. Then the bill came.',len:'1:53'}]},
    {id:'the-night-nurse',title:'The Night Nurse',rank:40,
     tags:['Hidden identity','Hospital','Karma'],
     hook:'She slapped the night nurse. Then her son needed surgery.',
     log:'Late at night in the ER, a rich wife demands to be treated before a feverish child and slaps the woman in plain scrubs who says no. Minutes later her own son is rushed in. "Page the chief of trauma!"',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/8d889788-b55c-46b4-b8b5-f5ca42b5e39f.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/0e188230-7ced-47e2-9b93-3705b086f1ae.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/fcf039ec-4598-4828-993e-c62bed289371.jpg',
     eps:[
      {file:'the-night-nurse-1',date:'2026-11-30',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/fcf039ec-4598-4828-993e-c62bed289371.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/88eabec9-6189-4839-9337-47873197e2e8.mp4',title:'She slapped the night nurse. Then her son needed surgery.',len:'1:38'}]},
    {id:'the-reunion',title:'The Reunion',rank:41,
     tags:['Hidden identity','Revenge','Reunion'],
     hook:'She spilled wine on her at the reunion. Then the guest of honor was announced.',
     log:'Ten years after school, Nora walks into the class reunion and the old queen bee pours red wine over her dress at the door. All night everyone fawns over the wrong woman, believing she is the donor who rebuilt the school.',
     loop:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/651fbc78-155d-44c5-8620-4417df969bf7.mp4',loopImg:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/321d8e2b-4bfd-4245-bd17-81b35328dadc.jpg',cover:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5f307745-25a7-4de1-9202-5c5798bdd0e8.jpg',
     eps:[
      {file:'the-reunion-1',date:'2026-11-30',poster:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/5f307745-25a7-4de1-9202-5c5798bdd0e8.jpg',src:'https://d2ol7oe51mr4n9.cloudfront.net/user_31GVMoDX2uodDwpnWOW1KIieMJr/be6c1cff-3bac-4ca5-a0ac-35f41893c7ca.mp4',title:'She spilled wine on her at the reunion. Then the guest of honor was announced.',len:'1:21'}]}
  ];
  // Asset names are files in assets/microdramas/ (without extension), or full https URLs
  // (newer episodes are served from the Higgsfield CDN). loopImg goes with a URL loop.
  function isUrl(n){return /^https?:\/\//.test(n||'')}
  function img(n){return isUrl(n)?n:'assets/microdramas/'+n+'.jpg'}
  function loopVid(s){return isUrl(s.loop)?s.loop:'assets/microdramas/'+s.loop+'.mp4'}
  function loopImg(s){return s.loopImg||img(s.loop)}
  function freeSrc(e){return e.src||'media/episodes/'+e.file+'.mp4'}
  var playlist=[];
  series.forEach(function(s){s.eps.forEach(function(e,i){e.series=s;e.n=i+1;e.id=e.file;e.locked=e.n>FREE_EPS;playlist.push(e)})});

  // Per-viewer convenience only (watch progress).
  function read(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
  function write(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  write('bw-premium',null); // old preview flag, no longer used

  // The session lives in an HttpOnly cookie. Some browsers drop it (strict privacy settings,
  // private windows), so the coins seemed gone after paying. The server also hands out the
  // same signed session as a token; we keep it here and send it along as a fallback.
  var SESSION='bw-session';
  if(typeof location!=='undefined'&&/^#s=/.test(location.hash)){write(SESSION,decodeURIComponent(location.hash.slice(3)));try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
  function auth(h){var t=read(SESSION);h=h||{};if(t)h.Authorization='Bearer '+t;return h}
  function keep(d){if(d&&typeof d.token==='string')write(SESSION,d.token);else if(d&&d.gone)write(SESSION,null);return d}

  // Premium and coins come from the server (/api/me checks Stripe).
  var pickers=[];function redraw(){pickers.forEach(function(f){f()})}
  var member={premium:false,checkout:false,yearly:false,coins:0,unlocked:[],adsLeft:ADS_PER_DAY},pending=null,plan='year';
  function setWallet(d){if(typeof d.coins==='number')member.coins=d.coins;if(d.unlocked)member.unlocked=d.unlocked;if(typeof d.adsLeft==='number')member.adsLeft=d.adsLeft;if(d.coins!==undefined||d.member)member.member=member.member||!!d.member||typeof d.coins==='number'&&d.coins>0;announce()}
  // assets/account.js shows the balance in the header and listens for changes.
  function announce(){try{document.dispatchEvent(new CustomEvent('bw:member',{detail:member}))}catch(e){}}
  function membership(force){
    if(!pending||force){
      // BWCalm (assets/consent.js) holds the call back while the page keeps reloading.
      pending=new Promise(function(go){if(window.BWCalm)BWCalm(go);else go()})
        .then(function(){return fetch('/api/me',{credentials:'same-origin',headers:auth()})})
        .then(function(r){return r.ok?r.json():{}}).then(keep)
        .catch(function(){return {}})
        .then(function(d){member.premium=!!d.premium;member.checkout=!!d.checkout;member.yearly=!!d.yearly;member.member=!!d.member;member.email=d.email||'';setWallet(d);announce();return member});
    }
    return pending;
  }
  // Meta Pixel helper (assets/meta-pixel.js loads after this file, so look it up per call).
  // The same events go to Google Analytics (assets/ga.js), each with its own consent check.
  function meta(name,params,id){try{if(window.BWMeta)BWMeta.track(name,params,id)}catch(e){}try{if(window.BWGa)BWGa.track(name,params,id)}catch(e){}}
  function metaCtx(){try{return window.BWMeta?BWMeta.ctx():{mc:0}}catch(e){return {mc:0}}}
  // /api/activate answers with the purchase once (track: [{name,value,currency,id,…}]);
  // the server sends the same events through the Conversions API with the same IDs.
  function purchased(d){
    (d&&d.track||[]).forEach(function(t){
      var p={value:t.value,currency:t.currency,content_ids:t.content_ids,content_type:'product',content_name:t.content_name,num_items:1};if(t.predicted_ltv)p.predicted_ltv=t.predicted_ltv;meta(t.name,p,t.id);
    });
  }
  function post(url,msg,label,btn,body){
    body=Object.assign({meta:metaCtx()},body||{});
    if(btn){btn.disabled=true;btn.dataset.label=btn.textContent;btn.textContent=label}
    if(msg)msg.textContent='';
    return fetch(url,{method:'POST',credentials:'same-origin',headers:auth({'Content-Type':'application/json'}),body:JSON.stringify(body)})
      .then(function(r){return r.json()})
      .then(function(d){if(d.url){location.href=d.url;return}throw new Error(d.error||'')})
      .catch(function(e){
        if(btn){btn.disabled=false;btn.textContent=btn.dataset.label}
        if(msg)msg.textContent=e.message||'That did not work. Please try again in a moment.';
      });
  }

  return {
    series:series,playlist:playlist,img:img,loopVid:loopVid,loopImg:loopImg,freeSrc:freeSrc,
    tags:series.reduce(function(a,s){s.tags.forEach(function(t){if(a.indexOf(t)<0)a.push(t)});return a},[]),
    find:function(id){return playlist.filter(function(e){return e.id===id})[0]},
    progress:function(){return read('bw-progress')||{}},
    // Where "Keep watching" picks up: the last episode watched, or the next one of the same
    // series once it was watched to the end. unlocked (optional, from BW.membership) is the
    // fallback when this browser kept no progress, e.g. after Instagram's in-app browser.
    resume:function(unlocked){
      var p=read('bw-progress')||{},id=p._last,i=-1;
      if(id)i=playlist.findIndex(function(e){return e.id===id});
      if(i>=0){
        var e=playlist[i],q=p[id],nx=playlist[i+1];
        if(q&&q.d&&q.t>=q.d-3&&nx&&nx.series===e.series)return nx;
        return e;
      }
      if(unlocked&&unlocked.length){
        var last=unlocked[unlocked.length-1],k=playlist.findIndex(function(e){return e.id===last});
        if(k>=0)return playlist[k];
      }
      return null;
    },
    saveProgress:function(id,t,dur){var p=read('bw-progress')||{};p[id]={t:Math.floor(t),d:Math.floor(dur)};p._last=id;write('bw-progress',p)},
    membership:membership,
    isPremium:function(){return member.premium},
    canBuy:function(){return member.checkout},
    // Premium checkout. plan: 'month' or 'year'; without it, the plan picked on the page.
    checkout:function(btn,msg,which){
      var p=PLANS[which||(member.yearly?plan:'month')]||PLANS.month;
      if(p.id==='year'&&!member.yearly)p=PLANS.month;
      meta('InitiateCheckout',{value:p.value,currency:'EUR',content_ids:['premium-'+p.id+'ly'],content_type:'product',content_name:p.id==='year'?'Buckswood Premium (yearly)':'Buckswood Premium',num_items:1});
      // On the watch page: which episode led to Premium (counted per series, api/elat-stats.js).
      var here=/^\/watch(\.html)?$/.test(location.pathname)?(location.hash.slice(1)||new URLSearchParams(location.search).get('ep')||''):'';
      return post('/api/checkout',msg,'Opening checkout…',btn,{plan:p.id,ep:playlist.some(function(e){return e.id===here})?here:undefined});
    },
    plans:PLANS,
    // Monthly/yearly switch inside a Premium card. el gets the buttons; price shows the
    // chosen plan's monthly price (an element with .amount, .per and .note children).
    // Stays hidden while the yearly plan is not on sale.
    planPicker:function(el,price){
      function draw(){
        el.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.plan===plan?'true':'false')});
        var p=PLANS[member.yearly?plan:'month'];
        if(price){price.querySelector('.amount').textContent=p.price;price.querySelector('.per').textContent=p.per;price.querySelector('.note').textContent=p.note}
      }
      el.innerHTML='';el.className=(el.className.replace(/\s*plan-switch/,'')+' plan-switch').trim();el.setAttribute('role','group');el.setAttribute('aria-label','Billing');
      ['month','year'].forEach(function(id){
        var b=document.createElement('button');b.type='button';b.dataset.plan=id;b.textContent=PLANS[id].label;
        if(PLANS[id].save){var t=document.createElement('span');t.className='save';t.textContent=PLANS[id].save;b.appendChild(t)}
        b.addEventListener('click',function(){plan=id;redraw()});
        el.appendChild(b);
      });
      pickers.push(draw);
      el.hidden=true;draw();
      membership().then(function(m){el.hidden=!m.yearly||m.premium;draw()});
    },
    // Meta Pixel events from the pages (no-op without consent).
    track:meta,
    // Story Chat funnel, counted once per browser and step (api/_storystats.js). No cookie, nothing personal.
    storyStep:function(series,ev,ch){
      try{
        var k='bw-sst-'+series+'-'+ev+(ch?'-'+ch:''),done=localStorage.getItem(k);
        if(done)return;localStorage.setItem(k,'1');
        var body=JSON.stringify({s:series,ev:ev,ch:ch||undefined});
        if(navigator.sendBeacon&&navigator.sendBeacon('/api/story',new Blob([body],{type:'application/json'})))return;
        fetch('/api/story',{method:'POST',credentials:'same-origin',keepalive:true,headers:{'Content-Type':'application/json'},body:body}).catch(function(){});
      }catch(e){}
    },
    portal:function(msg){return post('/api/portal',msg,'',null)},
    // ---- paid episodes ----
    FREE_EPS:FREE_EPS,EP_COINS:EP_COINS,packs:PACKS,
    coins:function(){return member.coins},
    isUnlocked:function(e){return member.unlocked.indexOf(e.id)>=0},
    canWatch:function(e){return !e.locked||member.premium||member.unlocked.indexOf(e.id)>=0},
    buyCoins:function(pack,back,btn,msg,to){
      var p=PACKS.filter(function(x){return x.id===pack})[0];
      if(p)meta('InitiateCheckout',{value:parseFloat(p.price.replace(/[^0-9.]/g,'')),currency:'USD',content_ids:[pack],content_type:'product',content_name:p.coins+' Buckswood Coins',num_items:1});
      return post('/api/coins',msg,'Opening checkout…',btn,{pack:pack,back:back,to:to});
    },
    // Spend coins on an episode. Resolves with the server's answer ({ok} or {error,coins}).
    purchased:purchased,
    unlock:function(e){
      return fetch('/api/unlock',{method:'POST',credentials:'same-origin',headers:auth({'Content-Type':'application/json'}),body:JSON.stringify({ep:e.id})})
        .then(function(r){return r.json()}).catch(function(){return {error:'That did not work. Please try again in a moment.'}})
        .then(function(d){
          setWallet(d);
          if(d.ok&&member.unlocked.indexOf(e.id)<0){member.unlocked.push(e.id);if(!d.premium)meta('UnlockContent',{content_ids:[e.id],content_name:e.series.title+' – Episode '+e.n,content_type:'product',coins:EP_COINS})}
          return d;
        });
    },
    // Coins for a rewarded ad: without a ticket the server hands one out, with it the coins.
    AD_COINS:AD_COINS,ADS_PER_DAY:ADS_PER_DAY,
    adsLeft:function(){return member.adsLeft},
    adReward:function(ticket){
      return fetch('/api/ad-reward',{method:'POST',credentials:'same-origin',headers:auth({'Content-Type':'application/json'}),body:JSON.stringify(ticket?{ticket:ticket}:{})})
        .then(function(r){return r.json()}).catch(function(){return {error:'That did not work. Please try again in a moment.'}})
        .then(function(d){keep(d);setWallet(d);return d});
    },
    // Credit a coin pack after Stripe sends the viewer back with ?paid=cs_…
    activate:function(id){
      return fetch('/api/activate?session_id='+encodeURIComponent(id),{credentials:'same-origin',headers:auth()})
        .then(function(r){return r.json()}).catch(function(){return {}})
        .then(function(d){keep(d);setWallet(d);purchased(d);return d});
    },
    // "Remove from this browser": the cookie is cleared by the server, the token here.
    forget:function(){write(SESSION,null)},
    keep:keep,
    auth:auth,
    // After paying: did the coins arrive in this browser? (false = browser keeps no session)
    walletVisible:function(){return member.coins>0||member.unlocked.length>0||member.premium
    },
    // Where the video file is: static for free episodes, from /api/play for paid ones.
    source:function(e){
      if(!e.locked)return Promise.resolve(freeSrc(e));
      return fetch('/api/play?ep='+encodeURIComponent(e.id),{credentials:'same-origin',headers:auth()})
        .then(function(r){return r.json()}).then(function(d){if(d.url)return d.url;throw new Error(d.error||'')});
    }
  };
})();

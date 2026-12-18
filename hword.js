/* hword.js: Huddle Word, a football word puzzle in the Clubhouse. Guess the hidden word; each tile turns
   green (right letter, right spot), yellow (in the word, wrong spot) or gray (not in the word).
   Real progression: five levels that unlock as he wins.
     Rookie        4 letters, 7 guesses              3 wins to unlock Starter
     Starter       5 letters, 6 guesses              5 wins to unlock Pro
     Pro           5 letters, 6 guesses, Hard Mode   5 wins to unlock All-Pro
     All-Pro       6 letters, 6 guesses              6 wins to unlock Hall of Fame
     Hall of Fame  NFL team names (4 to 10 letters) and 7-letter words, 6 guesses
   Word of the Day (one per level, the same all day) and unlimited Practice.
   Guesses must be real words: wordlist.js holds the dictionary.
   Saved in HUD.store('hword'): {top, lv, hard, wins[], played[], dist{lv:[]}, streak, best, dstreak,
     dlast, daily{lv:{date,rows,done,won}}, recent{lv:[]}} */
(()=>{
'use strict';
const C=window.__club;if(!window.HUD||!C||typeof TEAMS==='undefined')return;
const H=window.HUD,esc=C.esc;

/* ---------- the words: WORD|a one-sentence football meaning ---------- */
const W4=`PUNT|A punt is a kick on fourth down: the punter drops the ball and kicks it far down the field before it touches the ground.
KICK|A kick sends the ball with the foot, like a kickoff, a punt or a field goal.
SNAP|The snap is when the center hands or throws the ball back to the quarterback to start the play.
SACK|A sack is when the defense tackles the quarterback behind the line of scrimmage before he can throw.
GOAL|The goal line is the edge of the end zone; cross it with the ball and you score a touchdown.
PASS|A pass is when a player throws the ball to a teammate, usually the quarterback to a receiver.
BALL|The football is shaped like a long oval with pointed ends, so it spins in a spiral when thrown well.
TEAM|A football team has eleven players on the field at a time: offense, defense or special teams.
HIKE|Hike is what the quarterback yells to tell the center to snap the ball.
DOWN|A down is one play; the offense gets four downs to go ten yards.
YARD|A yard is three feet, and a football field is one hundred yards from goal line to goal line.
LINE|The line of scrimmage is the imaginary line where the ball sits before each play.
RUSH|A rush is a running play, or the defense charging hard at the quarterback.
BOMB|A bomb is a very long pass thrown deep down the field.
CAMP|Training camp is where a team practices every day in summer before the season starts.
COIN|The coin toss before the game decides which team gets to pick kicking or receiving first.
TOSS|A toss is a short underhand pitch from the quarterback to a running back.
FAKE|A fake is a trick that makes the defense think one thing will happen when another will.
FLAG|A referee throws a yellow flag on the field when a team breaks a rule.
GAME|An NFL game has four quarters of fifteen minutes each.
HALF|A game has two halves, and halftime is the break between them.
HOLD|Holding is a penalty for grabbing a player who does not have the ball.
JUKE|A juke is a quick fake step that makes a tackler go the wrong way.
LOSS|A loss of yards happens when the ball carrier is tackled behind where the play started.
PLAY|A play is one action from the snap until the whistle blows it dead.
SPIN|A spin move is when a runner twirls all the way around to get away from a tackler.
ZONE|In zone coverage each defender guards an area of the field instead of one player.
DIVE|A dive is a quick, straight-ahead run right up the middle.
DRAW|A draw play looks like a pass, then the quarterback hands the ball to the running back.
TURF|Turf is the surface of the field, real grass or fake grass.
PADS|Players wear shoulder pads to protect their bodies when they hit and tackle.
BOWL|The Super Bowl is the NFL championship game played at the end of every season.
WEEK|The NFL regular season is played one game per week for eighteen weeks.
HOME|The home team plays in its own stadium in front of its own fans.
AWAY|The away team travels to play in the other team's stadium.
WINS|A team's record counts its wins, losses and ties.
TIES|A tie happens when an overtime ends with the score still even.
SPOT|The spot is where the referee puts the ball down after a play ends.
TRAP|A trap block lets a defender through, then a lineman blocks him from the side.
POST|A post route runs straight down the field, then cuts toward the goal posts in the middle.
CURL|On a curl route the receiver runs forward, then turns back toward the quarterback.
FLAT|The flat is the area near the sideline, close to the line of scrimmage.
SEAM|The seam is the open space between two zone defenders, often up the middle.
DIME|A dime defense uses six defensive backs to stop a passing play.
SLOT|The slot is the spot between the last lineman and the wide receiver.
EDGE|An edge rusher attacks the quarterback from the outside end of the line.
NOSE|The nose tackle lines up right across from the center in the middle of the defense.
WING|A wingback lines up just behind and outside the tight end.
DEEP|A deep pass goes far down the field, over the defense.
FANS|Fans cheer from the stands and make noise to help their team.
KNEE|A quarterback can take a knee to end a play safely and run time off the clock.
CHIP|A chip block is a quick bump on a pass rusher before the blocker runs his route.
PICK|A pick is another word for an interception, when the defense catches a pass.
STAR|A star player is one of the very best on the team.
LEAP|A leap is a big jump, like a receiver leaping to catch a high pass.
GAPS|Gaps are the spaces between offensive linemen where runners try to go.
SWIM|The swim move is when a pass rusher swings his arm over a blocker like a swimmer.
BULL|A bull rush is when a pass rusher drives straight into a blocker to push him back.
TAPE|Players wrap tape around their wrists and ankles for support.
HASH|The hash marks are the short lines in the middle of the field where the ball is placed.
MIKE|Mike is the name for the middle linebacker, who often calls the defense's plays.
FAIR|A fair catch is when the returner waves his hand so he can catch a punt without being hit.
TIME|A timeout stops the clock so a team can talk and plan.
SIDE|The sideline is the boundary line on each side of the field.`;

const W5=`BLITZ|A blitz is when extra defenders, like linebackers or safeties, rush the quarterback.
PUNTS|Punts are kicks on fourth down that push the other team far back down the field.
SNAPS|Snaps are the handoffs from the center that start every play.
SACKS|Sacks are tackles of the quarterback behind the line of scrimmage.
FIELD|The field is one hundred yards long with an end zone at each end.
KICKS|Kicks include kickoffs, punts, field goals and extra points.
GOALS|Field goals are worth three points when the kick goes between the goal posts.
CATCH|A catch is when a receiver grabs the ball and holds on to it.
THROW|A throw is a pass, usually from the quarterback to a receiver.
COACH|The head coach leads the team, picks the plays and decides what to do on fourth down.
CLEAT|A cleat is a football shoe with spikes on the bottom so players do not slip.
PYLON|A pylon is the soft orange marker at each corner of the end zone.
FLAGS|Flags are thrown by referees when there is a penalty.
DRIVE|A drive is all the plays a team runs in a row while it has the ball.
YARDS|Yards measure how far the ball moves; ten yards earns a first down.
GUARD|A guard is an offensive lineman who lines up next to the center.
BLOCK|A block is when a player uses his body to keep a defender away from the ball carrier.
SCORE|The score shows how many points each team has.
CROWD|The crowd is all the fans in the stadium, and a loud crowd makes it hard for the other team to hear.
RALLY|A rally is a comeback, when a team that is behind scores again and again.
SLANT|A slant route is a quick cut across the middle at an angle.
ROUTE|A route is the path a receiver runs so the quarterback knows where to throw.
SPIKE|A spike is when the quarterback throws the ball into the ground to stop the clock, or a player slams it after a touchdown.
DOWNS|Downs are the four tries an offense gets to gain ten yards.
TEAMS|There are thirty-two teams in the NFL.
PLAYS|Plays are drawn up in the playbook and called in the huddle.
HIKES|Hikes are snaps, the moments every play begins.
STRIP|A strip is when a defender punches or pulls the ball out of a runner's arms.
SWEEP|A sweep is a run toward the sideline with blockers leading the way.
TRICK|A trick play fools the defense, like a flea flicker or a fake punt.
POWER|A power run sends a pulling guard to block in front of the running back.
DRAWS|Draws are runs that start out looking like passes.
FADES|A fade route goes deep toward the corner, and the quarterback lofts the ball over the defender.
FLATS|The flats are the short areas near each sideline where backs catch quick passes.
CURLS|Curls are routes where the receiver stops and turns back toward the ball.
POSTS|Goal posts are the tall yellow uprights that field goals must go between.
WHEEL|A wheel route starts toward the sideline, then turns and races straight up the field.
CROSS|A crossing route runs across the field from one side to the other.
DIVES|Dives are quick runs straight up the middle of the line.
JUKES|Jukes are quick fake moves that leave tacklers grabbing air.
SPINS|Spins are moves where a runner whirls around to slip a tackle.
STIFF|A stiff arm is when a runner pushes a tackler away with a straight arm.
CHAIN|The chain is ten yards long and shows where the offense must reach for a first down.
CLOCK|The game clock counts down fifteen minutes in each quarter.
GLOVE|Receivers wear sticky gloves to help them catch the ball.
BENCH|The bench is where players sit on the sideline when they are not in the game.
BOOTH|The broadcast booth is where announcers sit high above the field and call the game.
ZONES|Zones are the areas of the field that defenders guard in zone coverage.
COVER|Cover 2 and Cover 3 are names for how the defense splits up the deep parts of the field.
DEPTH|A depth chart lists who starts at each position and who comes in next.
DIMES|Dimes are defenses with six defensive backs.
SPEED|Speed helps a runner get to the edge and outrun the defense.
JUMPS|Jumps help receivers catch high passes and blockers knock down kicks.
TRAPS|Traps are blocks that hit a defender from the side.
SLOTS|Slot receivers line up inside, between the tackle and the wide receiver.
WINGS|Wings are players who line up just outside the tight end.
EDGES|The edges are the outside ends of the line where fast rushers attack.
PICKS|Picks are interceptions, passes caught by the defense.
LOOSE|A loose ball is a fumble that anyone can grab.
SQUIB|A squib kick bounces along the ground so it is hard to return.
SNEAK|A quarterback sneak is when the quarterback dives forward right behind the center.
DELAY|Delay of game is a five-yard penalty when the offense does not snap the ball in time.
FALSE|A false start is a penalty when an offensive player moves before the snap.
START|The starters are the players who begin the game on the field.
FOULS|Fouls are rule breaks that bring penalties.
JUDGE|The line judge is a referee who watches the line of scrimmage and the sideline.
FINAL|The final score is the score when the game clock hits zero.
TITLE|A title is a championship, like a division title or the Super Bowl.
RINGS|Super Bowl winners each get a big championship ring.
CHAMP|The champ is the team that wins it all.
GAMES|Every team plays seventeen games in the regular season.
WEEKS|The regular season lasts eighteen weeks, including one bye week off.
DRAFT|In the draft, teams take turns picking new players from college.
SQUAD|The practice squad is a group of players who practice with the team but do not play in games.
STAFF|The coaching staff includes the head coach and coordinators for offense, defense and special teams.
CAMPS|Camps are the summer practices before the season.
DRILL|A drill is a practice exercise that works on one skill, like catching or tackling.
CONES|Cones are used at practice to mark where players run.
SLEDS|Blocking sleds are padded machines linemen push at practice.
CHEER|Fans cheer when their team makes a great play.
CHANT|A chant is when the whole crowd yells the same words together, like "Defense! Defense!"
SEATS|Fans sit in seats that rise up around the field.
DOMES|Some teams play in domes, stadiums with a roof, so rain and snow stay out.
GRASS|Many fields are real grass, and some are fake grass called turf.
MUDDY|A muddy field makes the ball slippery and players slide.
BACKS|Backs are the players behind the line, like running backs and fullbacks.
FRONT|The defensive front is how the linemen and linebackers line up.
STACK|A stack is when one receiver lines up right behind another.
SHADE|A shade is when a defensive lineman lines up a little to one side of a blocker.
SPLIT|A split is how far a receiver lines up from the rest of the formation.
TIGHT|The tight end lines up right next to the tackle and can block or catch.
SHIFT|A shift is when several offensive players change spots before the snap.
CALLS|Play calls tell everyone on the team what to do on the next play.
COUNT|The snap count is the word or number the quarterback uses to start the play.
CHECK|A checkdown is a short, safe pass to a nearby back when the deep routes are covered.
READS|Reads are what the quarterback looks at to decide where to throw.
FAKES|Fakes trick the defense into chasing the wrong player.
PITCH|A pitch is a quick toss of the ball to a running back heading outside.
GAINS|Gains are yards moved forward on a play.
FIRST|A first down gives the offense four new tries.
THIRD|Third down is often the biggest down, because a miss usually means a punt.
EXTRA|The extra point is a short kick after a touchdown worth one point.
POINT|Points are scored with touchdowns, field goals, safeties and extra points.
BLAST|A blast is a powerful run straight into the line behind a lead blocker.
PULLS|A guard pulls when he runs sideways along the line to lead block.
LEADS|A lead block is when a fullback runs ahead of the ball carrier to clear the way.
WEDGE|A wedge is a group of blockers forming a V shape on a kickoff return.
SEALS|A seal block walls a defender off so the runner can go by.
CRACK|A crack block is when a receiver blocks back toward the middle of the field.
SWATS|Swats are when a defender knocks the ball down out of the air.
HURRY|A hurry is when a pass rusher makes the quarterback throw before he is ready.
PRESS|Press coverage means a cornerback lines up right in front of the receiver to jam him.
STUNT|A stunt is when defensive linemen cross paths to confuse the blockers.
OWNER|The owner is the person who owns the team.
SCOUT|A scout watches players to help the team decide who to draft or sign.
LOGOS|Every team has a logo on its helmet.
COLOR|Team colors are on the jerseys, helmets and the end zone.
VISOR|A visor is a clear shield on the front of a helmet that protects the eyes.
MOVES|Moves like jukes, spins and stiff arms help runners escape tacklers.
QUICK|A quick pass comes out of the quarterback's hand very fast.
SHORT|A short pass gains a few yards and is hard to intercept.
BOUND|Out of bounds is anywhere past the sidelines or end lines.
LINES|The yard lines across the field are marked every five yards.
HANDS|A receiver with good hands catches almost everything thrown to him.
RAISE|Referees raise both arms straight up to signal a touchdown.
SPACE|Space is open field where a fast player can make people miss.
SWING|A swing pass goes to a running back as he runs out toward the sideline.
SCRUM|A scrum is a pile of players fighting for a loose ball.
FIGHT|A fight song is the song a team's band plays after a score.
BANDS|Marching bands play at halftime.
SHOUT|Players shout the signals at the line so everyone can hear.
PRIDE|Players play with pride for their team and their city.
TOUGH|Football players must be tough to play through big hits.
HEART|A player with heart never gives up, even when his team is behind.
AGILE|An agile player can change direction very quickly.
STEAL|A steal is when a defender takes the ball away.
SCORE|Scoring means putting points on the board.
LUNGE|A lunge is a dive forward to reach for the ball or a tackle.
DODGE|A runner dodges tacklers by moving out of the way.
GRABS|Grabs are catches, especially tough ones.
SWIPE|A swipe is a quick hand slap to knock the ball loose.
DUMMY|A dummy is a padded bag that players hit at practice.
CLASH|A clash is a big game between two great teams.
RIVAL|A rival is a team you play every year and really want to beat.
STATS|Stats are numbers that show how a player did, like yards, catches and touchdowns.
RECAP|A recap tells the story of a game after it is over.
TRAIN|Trainers take care of hurt players on the sideline.
WATER|Players drink water on the sideline to stay strong.
ARENA|Some football is played indoors in an arena, a stadium with a roof over the field.
TOUCH|In touch football you tag the runner with two hands instead of tackling him.
UNITS|A team has three units: offense, defense and special teams.
ROLLS|A quarterback rolls out when he runs to one side to buy more time to throw.
SCOOP|A scoop and score is when a defender picks up a fumble and runs it in for a touchdown.
FORCE|A forced fumble is when a defender knocks the ball loose from the runner.
TEMPO|Tempo is how fast the offense runs its plays, and a hurry-up offense uses a fast tempo.
STEPS|A quarterback takes three, five or seven steps back on his drop before he throws.
PLANT|A runner plants his foot in the ground so he can cut hard the other way.
BURST|Burst is the quick speed a runner shows when he hits the hole.
ANGLE|A good tackler takes the right angle to cut off the runner before he reaches the sideline.
TOWEL|Quarterbacks keep a towel on their belt to keep their hands dry.
BRACE|Linemen often wear a knee brace to protect their knees.
STAND|A goal-line stand is when the defense stops the offense right at the goal line.`;

const W6=`TACKLE|A tackle is bringing the ball carrier to the ground, and it is also the name of a lineman on the end of the line.
FUMBLE|A fumble is when a player drops the ball while it is still live, and either team can grab it.
HUDDLE|The huddle is when the players gather close so the quarterback can tell them the play.
HELMET|A helmet protects a player's head and has a face mask in front.
SAFETY|A safety is a deep defender, and it is also a two-point score when the offense is tackled in its own end zone.
PUNTER|The punter kicks the ball away on fourth down.
KICKER|The kicker kicks off and tries field goals and extra points.
HOLDER|The holder catches the snap and holds the ball on the ground for the kicker.
SPIRAL|A spiral is a perfect pass that spins tightly through the air.
ONSIDE|An onside kick is a short kickoff the kicking team tries to get back.
SCREEN|A screen pass lets the defense rush in, then the ball goes to a player behind a wall of blockers.
OPTION|In an option play the quarterback decides whether to keep the ball or pitch it to a runner.
NICKEL|A nickel defense uses five defensive backs, one more than usual.
RUSHER|A pass rusher tries to get past the blockers and sack the quarterback.
SEASON|The NFL season runs from September to the Super Bowl in February.
ROOKIE|A rookie is a player in his first year in the NFL.
ROSTER|The roster is the list of every player on the team.
UMPIRE|The umpire is a referee who stands near the line and watches the blockers.
REVIEW|A review is when referees watch a replay to check if a call was right.
TROPHY|The Super Bowl winner gets the Lombardi Trophy, a silver football on a stand.
ANTHEM|The national anthem is sung before every game.
MASCOT|A mascot is a team's costumed character who cheers on the sideline.
RETURN|A return is running back a kickoff or a punt.
GUNNER|A gunner sprints down the field on punts to tackle the returner.
MOTION|Motion is when one player moves sideways before the snap.
SIGNAL|Referees use hand signals to show the crowd what happened.
FOURTH|On fourth down a team must decide to go for it, kick a field goal or punt.
ROBBER|A robber is a defender who sneaks into the middle to steal short passes.
CENTER|The center snaps the ball to the quarterback and is in the middle of the line.
CORNER|A cornerback covers wide receivers, and a corner route breaks toward the sideline pylon.
POCKET|The pocket is the safe space the linemen build around the quarterback.
PISTOL|The pistol is a formation where the quarterback stands a few yards back with a runner right behind him.
SPREAD|A spread offense lines up receivers wide across the field.
ZEBRAS|Zebras is a nickname for referees because of their black and white striped shirts.
YELLOW|The penalty flag is yellow so everyone can see it.
JERSEY|A jersey is the team shirt with the player's number on it.
CLEATS|Cleats have spikes on the bottom to grip the grass.
GLOVES|Gloves help players grip the ball and protect their hands.
PLAYER|A player is anyone on the team who suits up for the game.
LEAGUE|The NFL is a league of thirty-two teams.
HURDLE|A hurdle is when a runner jumps over a tackler.
DOUBLE|Double coverage is when two defenders guard one receiver.
BOUNCE|A runner bounces a run outside when the middle is clogged.
STRONG|The strong side is the side of the formation with the tight end.
SPRINT|A sprint is running as fast as you can.
DEFEND|To defend is to stop the other team from scoring.
SCORED|A team that scored put points on the board.
CAUGHT|A pass is caught when the receiver holds it and gets both feet in bounds.
THROWN|A ball is thrown by the passer to a receiver.
PASSER|The passer is the player who throws the ball, usually the quarterback.
RUNNER|The runner is the player carrying the ball.
DRIVES|Long drives use up the clock and wear out the defense.
BLOCKS|Blocks clear the way for the ball carrier.
KICKED|A kicked ball can be a punt, kickoff or field goal.
WINNER|The winner is the team with more points when the clock hits zero.
SCHEME|A scheme is the plan a coach uses for the whole offense or defense.
STANCE|A stance is how a player sets his feet and hands before the snap.
SHOVEL|A shovel pass is a short underhand flip forward to a runner.
LEAPER|A leaper is a player who jumps very high.
RIVALS|Rivals are teams that play each other every year in the same division.
LADDER|The agility ladder is a practice tool for fast feet.
TICKET|A ticket gets a fan into the stadium.
STANDS|The stands are where fans sit to watch the game.
FIELDS|Practice fields are where teams get ready during the week.
BACKUP|A backup is the player who goes in when the starter needs a rest or gets hurt.
TOWELS|Fans wave towels to cheer on their team.
CHEERS|Cheers are loud shouts of happiness from the crowd.
COLORS|Team colors make every team easy to spot.
STRIPE|Referees wear stripes, and helmets often have a stripe down the middle.
SPIKED|A spiked ball stops the clock.
UPSETS|An upset is when the team nobody expected to win wins.
LANDED|The ball landed right in the receiver's hands.
STREAK|A win streak is winning game after game in a row.`;

const W7=`LATERAL|A lateral is a toss of the ball sideways or backward to a teammate, and it can happen anywhere on the field.
SNAPPER|The long snapper throws the ball back between his legs on punts and field goals.
STADIUM|The stadium is the big building where the game is played and fans watch.
PLAYOFF|A playoff game is a game after the regular season where the loser goes home.
DEFENSE|The defense tries to stop the other team from scoring and take the ball away.
OFFENSE|The offense has the ball and tries to move down the field and score.
KICKOFF|The kickoff starts each half and follows every score.
SHOTGUN|In the shotgun formation the quarterback stands several yards behind the center.
WILDCAT|The wildcat is a formation where a running back takes the snap instead of the quarterback.
LINEMAN|A lineman plays on the offensive or defensive line, where the biggest players block and push.
WIDEOUT|A wideout is a wide receiver who lines up far out near the sideline.
BLOCKER|A blocker protects the quarterback or clears a path for the runner.
PENALTY|A penalty is a punishment for breaking a rule, usually losing yards.
OFFSIDE|Offside is a penalty when a defender crosses the line of scrimmage before the snap.
HOLDING|Holding is grabbing and holding a player to keep him from getting away.
TIMEOUT|Each team gets three timeouts in each half to stop the clock.
QUARTER|A quarter is one of the four fifteen-minute parts of a game.
CUTBACK|A cutback is when a runner suddenly changes direction against the flow of the defense.
BOOTLEG|On a bootleg the quarterback fakes a handoff and rolls out the other way.
ENDZONE|The end zone is the ten-yard area at each end where touchdowns are scored.
CAPTAIN|Team captains go to the middle of the field for the coin toss.
REFEREE|The referee is the head official who announces penalties to the crowd.
HANDOFF|A handoff is when the quarterback puts the ball right into a runner's hands.
AUDIBLE|An audible is when the quarterback changes the play at the line of scrimmage.
COUNTER|A counter run steps one way, then goes the other way to fool the defense.
PURSUIT|Pursuit is the whole defense chasing the ball carrier.
TACKLED|A tackled runner is down, and the play is over.
TRAINER|The trainer helps players stay healthy and checks on them when they get hurt.
RECEIVE|To receive the kickoff means to catch it and start on offense.
SIDEARM|A sidearm throw comes from low and to the side instead of over the top.
SPOTTED|The ball is spotted where the runner went down.
PIGSKIN|Pigskin is an old nickname for the football.
ROUGHED|Roughing the passer is a penalty for hitting the quarterback after he throws.
FORWARD|A forward pass is a throw toward the other team's end zone, and only one is allowed per play.
FUMBLED|A fumbled ball is loose until someone falls on it.
HALFWAY|Midfield is the fifty-yard line, halfway down the field.`;

const parse=(txt,n)=>txt.split('\n').map(l=>l.split('|')).filter(([w,d])=>w&&w.length==n&&/^[A-Z]+$/.test(w)&&d&&d.length>20).map(([w,d])=>({w,d}));
const uniq=a=>{const s=new Set();return a.filter(x=>!s.has(x.w)&&s.add(x.w))};
const L4=uniq(parse(W4,4)),L5=uniq(parse(W5,5)),L6=uniq(parse(W6,6)),L7=uniq(parse(W7,7));

/* team names: nicknames, letters only (the 49ers are the Niners here) */
const nickW=t=>TEAMS[t][1]=='49ers'?'NINERS':TEAMS[t][1].toUpperCase().replace(/[^A-Z]/g,'');
const TN=TEAMS.map((t,i)=>({w:nickW(i),d:`The ${TEAMS[i][1]} are the NFL team from ${TEAMS[i][0]}.`,team:i}));
const CITYW=TEAMS.map(t=>t[0].toUpperCase().replace(/[^A-Z]/g,''));

const LEVELS=[
 {k:'rookie',t:'Rookie',n:4,rows:7,need:3,list:L4,blurb:'4-letter words, 7 guesses'},
 {k:'starter',t:'Starter',n:5,rows:6,need:5,list:L5,blurb:'5-letter words, 6 guesses'},
 {k:'pro',t:'Pro',n:5,rows:6,need:5,list:L5,hard:true,blurb:'5 letters, Hard Mode always on'},
 {k:'allpro',t:'All-Pro',n:6,rows:6,need:6,list:L6,blurb:'6-letter words, 6 guesses'},
 {k:'hof',t:'Hall of Fame',n:0,rows:6,need:0,list:TN.concat(L7),blurb:'NFL team names and 7-letter words'}];

/* ---------- the dictionary ---------- */
const DICT={};
const words=n=>{if(!DICT[n]){const s=new Set(((window.HW_DICT||{})[n]||'').toUpperCase().split(' ').filter(Boolean));
 [L4,L5,L6,L7,TN].forEach(l=>l.forEach(x=>{if(x.w.length==n)s.add(x.w)}));CITYW.forEach(c=>{if(c.length==n)s.add(c)});DICT[n]=s}return DICT[n]};
const isWord=w=>words(w.length).has(w);

/* ---------- scoring ---------- */
function score(guess,ans){const n=ans.length,r=Array(n).fill('b'),left={};
 for(let i=0;i<n;i++){if(guess[i]==ans[i])r[i]='g';else left[ans[i]]=(left[ans[i]]|0)+1}
 for(let i=0;i<n;i++)if(r[i]!='g'&&left[guess[i]]>0){r[i]='y';left[guess[i]]--}
 return r}
const ORD=['1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th'];
/* Hard Mode: every green stays put and every yellow is used again */
function hardMiss(guess,rows,ans){
 for(const g of rows){const r=score(g,ans);
  for(let i=0;i<g.length;i++)if(r[i]=='g'&&guess[i]!=g[i])return`Hard Mode: the ${ORD[i]} letter must be ${g[i]}`;
  const need={};for(let i=0;i<g.length;i++)if(r[i]!='b')need[g[i]]=(need[g[i]]|0)+1;
  for(const c in need){const have=[...guess].filter(x=>x==c).length;if(have<need[c])return`Hard Mode: your guess must use ${c}`}}
 return null}

/* ---------- saved state ---------- */
function db(){const d=H.store('hword');d.top=d.top|0;d.lv=Math.min(d.lv|0,d.top);d.wins=d.wins||[0,0,0,0,0];d.played=d.played||[0,0,0,0,0];d.dist=d.dist||{};
 d.streak=d.streak|0;d.best=d.best|0;d.dstreak=d.dstreak|0;d.daily=d.daily||{};d.recent=d.recent||{};return d}
const dayKey=()=>C.today();

function dailyWord(lv){const list=LEVELS[lv].list,order=C.shuf(list.map((_,i)=>i),C.rng('hw-order-'+lv)),n=C.dayNum(dayKey());return list[order[((n%order.length)+order.length)%order.length]]}
function practiceWord(lv){const d=db(),list=LEVELS[lv].list,rec=d.recent[lv]=d.recent[lv]||[],dw=dailyWord(lv).w;
 let pool=list.filter(x=>!rec.includes(x.w)&&x.w!=dw);if(!pool.length){rec.length=0;pool=list.filter(x=>x.w!=dw)}
 const x=pool[Math.random()*pool.length|0];rec.push(x.w);if(rec.length>Math.min(40,list.length-2))rec.shift();return x}

/* ---------- styles ---------- */
const css=document.createElement('style');css.textContent=`
.hw{max-width:720px;margin:0 auto}
.hw-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px}
.hw-bar .seg button{min-height:44px;font-size:15px;font-weight:700;padding:0 16px}
.hw-lvbtn{min-height:44px;font-weight:800;font-size:15px}
.hw-prog{font-weight:700;font-size:15px;margin:0 0 12px;color:var(--mut)}
.hw-prog b{color:var(--ink)}
.hw-prog .bar{height:10px;border-radius:99px;background:var(--card2);overflow:hidden;margin-top:6px}
.hw-prog .bar i{display:block;height:100%;background:var(--acc);border-radius:99px;transition:width .5s}
.hw-board{display:grid;gap:6px;margin:0 auto;width:min(100%,calc(var(--n)*var(--ts) + (var(--n) - 1)*6px))}
.hw-row{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:6px}
.hw-row.hw-shake{animation:hwshake .45s}
.hw-t{aspect-ratio:1;display:grid;place-items:center;border:2px solid var(--line);border-radius:10px;font:800 calc(var(--ts)*.56)/1 var(--cond);text-transform:uppercase;background:var(--bg2);color:var(--ink);user-select:none}
.hw-t.hw-f{border-color:var(--mut);animation:hwpop .12s}
.hw-t.g,.hw-t.y,.hw-t.b{border-color:transparent;animation:hwflip .5s both;animation-delay:calc(var(--i)*.18s)}
.hw-t.g{background:#2fa84f;color:#fff}.hw-t.y{background:#d9a514;color:#fff}.hw-t.b{background:#3a4352;color:#dfe5ee}
.hw-t.done{animation:none}
.hw-row.hw-won .hw-t{animation:hwjump .5s both;animation-delay:calc(var(--i)*.1s)}
.hw-main{display:grid;gap:8px}
@media(min-width:900px){.hw{max-width:1100px}.hw-main{grid-template-columns:auto minmax(380px,1fr);gap:28px;align-items:start}.hw-right .hw-msg{margin-top:0}}
.hw-msg{min-height:30px;margin:8px 0 4px;text-align:center;font-weight:800;font-size:18px}
.hw-msg.bad{color:var(--bad)}
.hw-kb{display:grid;gap:7px;margin:4px auto 0;max-width:680px;user-select:none;touch-action:manipulation}
.hw-kr{display:flex;gap:6px;justify-content:center}
.hw-kb button{flex:1 1 0;min-width:0;max-width:62px;height:60px;min-height:0;padding:0;border-radius:10px;font:800 22px var(--cond);text-transform:uppercase;background:var(--card3);border:0;color:var(--ink)}
.hw-kb button.wide{flex:1.6 1 0;max-width:100px;font-size:17px}
.hw-kb button.g{background:#2fa84f;color:#fff}.hw-kb button.y{background:#d9a514;color:#fff}.hw-kb button.b{background:#1b222d;color:#6c7686}
.hw-tools{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:14px 0 4px}
.hw-tools button{min-height:48px;font-weight:700}
.hw-tools button[aria-pressed=true]{background:var(--acc);color:var(--acct);border-color:var(--acc)}
.hw-def{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px 18px;margin:12px 0 4px;font-size:19px;line-height:1.4}
.hw-def b{display:block;font:800 30px/1.1 var(--cond);letter-spacing:1px;color:var(--acc);margin-bottom:4px}
.hw-def .hw-hint{color:var(--warn)}
.hw-end{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.hw-end button{min-height:58px;padding:0 24px;font-size:18px;font-weight:800;border-radius:16px}
.hw-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;text-align:center;margin:8px 0 16px}
.hw-stats div{background:var(--card2);border-radius:14px;padding:10px 4px}.hw-stats b{display:block;font:800 34px/1 var(--cond)}.hw-stats small{color:var(--mut);font-size:13px;font-weight:600}
.hw-dist{display:grid;gap:5px}.hw-dist div{display:flex;align-items:center;gap:8px;font-weight:700}
.hw-dist i{display:block;background:var(--card3);border-radius:6px;padding:3px 8px;text-align:right;font-style:normal;min-width:26px}
.hw-dist i.on{background:var(--acc);color:var(--acct)}
.hw-lvl{display:grid;gap:10px;margin-top:10px}
.hw-lvl button{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;text-align:left;height:auto;min-height:72px;padding:10px 14px;border-radius:16px}
.hw-lvl button .n{font:800 30px var(--cond);width:40px;text-align:center}
.hw-lvl button b{display:block;font-size:18px}.hw-lvl button small{color:var(--mut);font-size:14px}
.hw-lvl button[aria-pressed=true]{border-color:var(--acc);box-shadow:inset 0 0 0 2px var(--acc)}
.hw-lvl button:disabled{opacity:.5}
.hw-how p{font-size:17px;line-height:1.45}.hw-how .ex{display:flex;gap:5px;margin:6px 0}.hw-how .ex .hw-t{width:44px;--ts:44px;animation:none}
@keyframes hwshake{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
@keyframes hwpop{50%{transform:scale(1.1)}}
@keyframes hwflip{0%{transform:rotateX(0);background:var(--bg2);color:var(--ink);border-color:var(--mut)}49%{transform:rotateX(90deg);background:var(--bg2);color:var(--ink);border-color:var(--mut)}50%{transform:rotateX(90deg)}100%{transform:rotateX(0)}}
@keyframes hwjump{40%{transform:translateY(-14px)}}
@media(max-width:560px){.hw-lvw{display:none}.hw-bar{flex-wrap:nowrap}.hw-bar .seg button{padding:0 9px;font-size:13px;white-space:nowrap}.hw-lvbtn{padding:0 10px;white-space:nowrap;font-size:14px}.hw-kb button{height:50px;font-size:19px}.hw-kr{gap:4px}.hw-kb{gap:6px}.hw-def{font-size:17px}}
@media(prefers-reduced-motion:reduce){.hw-t,.hw-row{animation:none!important}}`;
document.head.appendChild(css);

/* ---------- the game ---------- */
let el=null,run=null,msgT=0;
const ICON='<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>';

function newRun(mode,lv){const d=db();lv=lv==null?d.lv:lv;const L=LEVELS[lv];
 if(mode=='daily'){const dd=d.daily[lv];const x=dailyWord(lv);
  run={mode,lv,ans:x.w,def:x.d,team:x.team,rows:dd&&dd.date==dayKey()&&dd.w==x.w?dd.rows.slice():[],cur:'',done:false,won:false,hint:!!(dd&&dd.date==dayKey()&&dd.hint)};
  if(dd&&dd.date==dayKey()&&dd.done){run.done=true;run.won=dd.won}}
 else{const x=practiceWord(lv);run={mode,lv,ans:x.w,def:x.d,team:x.team,rows:[],cur:'',done:false,won:false,hint:false}}
 run.n=run.ans.length;run.max=L.rows;run.hard=!!(L.hard||d.hard);run.fresh=run.rows.length;
}
function saveDaily(){if(run.mode!='daily')return;const d=db();d.daily[run.lv]={date:dayKey(),w:run.ans,rows:run.rows.slice(),done:run.done,won:run.won,hint:run.hint};H.save()}

function progressHTML(){const d=db(),L=LEVELS[d.top];
 if(d.top>=LEVELS.length-1)return`<div class="hw-prog"><b>Hall of Fame</b> · every level unlocked · ${d.wins[4]} Hall of Fame wins · Streak <b>${d.streak}</b></div>`;
 const w=Math.min(d.wins[d.top],L.need);
 return`<div class="hw-prog"><b>${w} of ${L.need} wins</b> at ${esc(L.t)} to unlock <b>${esc(LEVELS[d.top+1].t)}</b> · Streak <b>${d.streak}</b><div class="bar"><i style="width:${w/L.need*100}%"></i></div></div>`}

function render(){if(!el)return;const d=db(),L=LEVELS[run.lv];
 el.innerHTML=C.top('Huddle Word')+`<div class="hw">
 <div class="hw-bar"><button class="hw-lvbtn" data-a="levels"><span class="hw-lvw">Level: </span>${esc(L.t)} ▾</button>
  <div class="seg" role="group" aria-label="Mode"><button data-mode="daily" aria-pressed="${run.mode=='daily'}">Word of the Day</button><button data-mode="practice" aria-pressed="${run.mode=='practice'}">Practice</button></div></div>
 ${progressHTML()}
 <div class="hw-main"><div class="hw-left"><div class="hw-board" style="--n:${run.n};--ts:44px">${Array.from({length:run.max},(_,r)=>rowHTML(r)).join('')}</div></div>
 <div class="hw-right"><div class="hw-msg" id="hwMsg"></div>
 <div id="hwAfter"></div>
 <div class="hw-kb" id="hwKb">${kbHTML()}</div>
 <div class="hw-tools">
  <button data-a="hint"${run.done||run.hint||run.rows.length<3?' disabled':''}>${run.hint?'Hint used':run.rows.length<3?"Coach's Hint after 3 guesses":"Coach's Hint"}</button>
  <button data-a="hard" aria-pressed="${run.hard}"${L.hard||run.rows.length?' disabled':''}>Hard Mode: ${run.hard?'On':'Off'}${L.hard?' (Pro)':''}</button>
  <button data-a="stats">Stats</button><button data-a="how">How to Play</button></div></div></div></div>`;
 fit();
 if(run.hint&&!run.done)showHint();
 if(run.done)showEnd(false);
}
/* size the tiles so the board and the keyboard fit on the screen together */
const wide=()=>innerWidth>=900;
function fit(){const b=el&&el.querySelector('.hw-board');if(!b)return;const n=run.n,box=b.parentElement.getBoundingClientRect();
 const avail=wide()?Math.min(el.clientWidth,1100)-410:Math.min(box.width,720),byW=Math.floor((avail-(n-1)*6)/n);
 const kb=el.querySelector('#hwKb'),kbH=wide()?0:(kb?kb.offsetHeight:180)+46,nav=innerWidth<=760?78:12;
 const top=b.getBoundingClientRect().top+scrollY;
 const byH=Math.floor((innerHeight-top-kbH-nav-(wide()?20:50))/run.max)-6;
 const ts=Math.max(30,Math.min(66,byW,byH));b.style.setProperty('--ts',ts+'px');b.style.width=wide()?(n*ts+(n-1)*6)+'px':''}
function rowHTML(r){const g=run.rows[r],res=g?score(g,run.ans):null,isCur=r==run.rows.length&&!run.done;
 return`<div class="hw-row${run.won&&r==run.rows.length-1?' hw-won':''}" data-r="${r}">${Array.from({length:run.n},(_,i)=>{
  const ch=g?g[i]:isCur?(run.cur[i]||''):'';const cls=res?res[i]+(r<run.fresh?' done':''):ch?'hw-f':'';
  return`<div class="hw-t ${cls}" style="--i:${i}">${ch}</div>`}).join('')}</div>`}
function keyStates(){const k={};run.rows.forEach(g=>{const r=score(g,run.ans);[...g].forEach((c,i)=>{const v=r[i];if(v=='g'||k[c]=='g')k[c]='g';else if(v=='y'||k[c]=='y')k[c]='y';else k[c]='b'})});return k}
function kbHTML(){const k=keyStates();const row=s=>[...s].map(c=>`<button data-k="${c}" class="${k[c]||''}" aria-label="${c}">${c}</button>`).join('');
 return`<div class="hw-kr">${row('QWERTYUIOP')}</div><div class="hw-kr">${row('ASDFGHJKL')}</div><div class="hw-kr"><button class="wide" data-k="ENTER">Enter</button>${row('ZXCVBNM')}<button class="wide" data-k="BACK" aria-label="Delete">⌫</button></div>`}
function paintRow(){const r=run.rows.length,row=el.querySelector(`.hw-row[data-r="${r}"]`);if(!row)return;
 row.querySelectorAll('.hw-t').forEach((t,i)=>{const ch=run.cur[i]||'';if(t.textContent!=ch){t.textContent=ch;t.className='hw-t'+(ch?' hw-f':'')}})}
function msg(t,bad){const m=el&&el.querySelector('#hwMsg');if(!m)return;m.textContent=t;m.className='hw-msg'+(bad?' bad':'');clearTimeout(msgT);if(t)msgT=setTimeout(()=>{if(m.textContent==t)m.textContent=''},2600)}
function shake(){const row=el.querySelector(`.hw-row[data-r="${run.rows.length}"]`);if(!row)return;row.classList.remove('hw-shake');void row.offsetWidth;row.classList.add('hw-shake');C.sfx('no')}

function key(k){if(!run||run.done||!el)return;
 if(k=='ENTER')return submit();
 if(k=='BACK'){run.cur=run.cur.slice(0,-1);paintRow();return}
 if(/^[A-Z]$/.test(k)&&run.cur.length<run.n){run.cur+=k;paintRow();C.sfx('tap')}}
function submit(){const g=run.cur;
 if(g.length<run.n){msg(`Not enough letters: this word has ${run.n}`,true);shake();return}
 if(!isWord(g)){msg('Not in the word list',true);shake();return}
 if(run.rows.includes(g)){msg('You already tried that word',true);shake();return}
 if(run.hard){const m=hardMiss(g,run.rows,run.ans);if(m){msg(m,true);shake();return}}
 run.rows.push(g);run.cur='';
 const won=g==run.ans,lost=!won&&run.rows.length>=run.max;
 if(won||lost){run.done=true;run.won=won}
 saveDaily();
 const r=run.rows.length-1,row=el.querySelector(`.hw-row[data-r="${r}"]`);
 if(row)row.outerHTML=rowHTML(r);
 C.sfx('flip');
 const wait=run.n*180+520;
 setTimeout(()=>{if(!el)return;el.querySelector('#hwKb').innerHTML=kbHTML();
  const hb=el.querySelector('[data-a="hint"]');if(hb&&!run.done&&!run.hint&&run.rows.length>=3){hb.disabled=false;hb.textContent='Coach\'s Hint'}
  const hd=el.querySelector('[data-a="hard"]');if(hd)hd.disabled=true;
  if(run.done)finish()},wait);
}
function showHint(){const a=el.querySelector('#hwAfter');a.innerHTML=`<div class="hw-def"><b class="hw-hint">Coach's Hint</b>${esc(run.def.replace(new RegExp('\\b'+run.ans+'\\b','ig'),'_'.repeat(run.n)).replace(new RegExp('\\b'+run.ans.slice(0,-1)+'\\w*','ig'),'_'.repeat(run.n)))}</div>`}

function finish(){const d=db(),lv=run.lv,L=LEVELS[lv],first=!run.counted;
 if(run.mode=='daily'){const dd=d.daily[lv];if(dd&&dd.counted)run.counted=true}
 if(!run.counted){run.counted=true;if(run.mode=='daily'){d.daily[lv].counted=true}
  d.played[lv]++;
  if(run.won){d.wins[lv]++;d.streak++;d.best=Math.max(d.best,d.streak);(d.dist[lv]=d.dist[lv]||Array(L.rows).fill(0))[run.rows.length-1]++;C.bump('hwWins');
   if(run.mode=='daily'){const y=C.dayNum(dayKey());d.dstreak=d.dlast==y-1?d.dstreak+1:d.dlast==y?d.dstreak:1;d.dlast=y}
   const left=run.max-run.rows.length,bonus=run.hint?0:Math.min(d.streak,5)*3,xp=10+left*4+bonus+(run.mode=='daily'?10:0)+lv*3;
   H.save();try{H.addXP(xp,'Huddle Word'+(run.hint?' (hint used)':''))}catch(e){}
   C.sfx('win');
   if(lv==d.top&&d.top<LEVELS.length-1&&d.wins[lv]>=L.need){d.top++;d.lv=d.top;H.save();const N=LEVELS[d.top];
    setTimeout(()=>C.levelUp({title:N.t,lines:[`You unlocked ${N.t}: ${N.blurb}.`,N.hard?'Hard Mode is always on: every green letter stays put and every yellow letter must be used again.':N.k=='hof'?'Now the answers are NFL team names and big 7-letter football words.':'Bigger words, tougher puzzles. Good luck, Coach!'],button:'Play '+N.t,then:()=>{newRun('practice',d.top);render()}}),run.n*180+900)}
  }else{d.streak=0;C.sfx('no')}
  H.save()}
 showEnd(true);
}
function showEnd(animate){const a=el.querySelector('#hwAfter');const d=db();
 const head=run.won?['Touchdown!','Great call!','Nice drive!','Big play!','First down!','Phew, just in time!','Last-second score!'][Math.min(run.rows.length-1,6)]:`The word was ${run.ans}`;
 a.innerHTML=`<div class="hw-def"><b>${esc(run.ans)}</b>${esc(run.def)}</div>
 <div class="hw-end">${run.mode=='practice'?'<button class="acc" data-a="next">Next Word</button>':'<button class="acc" data-a="practice">Play Practice</button>'}<button data-a="stats">Stats</button></div>`;
 msg(head,!run.won);
 if(run.mode=='daily'&&!run.won)msg(`The word was ${run.ans}. Come back tomorrow!`,true);
 const hb=el.querySelector('[data-a="hint"]');if(hb)hb.disabled=true;
}

function statsSheet(){const d=db(),lv=run?run.lv:d.lv,L=LEVELS[lv],dist=d.dist[lv]||Array(L.rows).fill(0),mx=Math.max(1,...dist);
 const tp=d.played.reduce((a,b)=>a+b,0),tw=d.wins.reduce((a,b)=>a+b,0);
 H.sheet(`<h2 style="font-size:26px">Huddle Word Stats</h2>
 <div class="hw-stats"><div><b>${tp}</b><small>Played</small></div><div><b>${tp?Math.round(tw/tp*100):0}%</b><small>Won</small></div><div><b>${d.streak}</b><small>Win streak</small></div><div><b>${d.best}</b><small>Best streak</small></div></div>
 <div class="hw-stats" style="grid-template-columns:repeat(2,1fr)"><div><b>${d.dstreak}</b><small>Word of the Day streak</small></div><div><b>${esc(LEVELS[d.top].t)}</b><small>Highest level</small></div></div>
 <h3>Guesses at ${esc(L.t)}</h3><div class="hw-dist">${dist.map((v,i)=>`<div><span style="width:16px">${i+1}</span><i class="${run&&run.won&&run.lv==lv&&run.rows.length==i+1?'on':''}" style="width:${8+v/mx*80}%">${v}</i></div>`).join('')}</div>
 <p class="mut" style="margin-top:14px">Wins at each level: ${LEVELS.map((x,i)=>`${esc(x.t)} ${d.wins[i]}`).join(' · ')}</p>`)}
function levelSheet(){const d=db();
 H.sheet(`<h2 style="font-size:26px">Pick a Level</h2><p class="mut">Win games to climb the ladder. You can replay any level you have unlocked.</p>
 <div class="hw-lvl">${LEVELS.map((L,i)=>`<button data-lv="${i}" aria-pressed="${run&&run.lv==i}"${i>d.top?' disabled':''}><span class="n">${i>d.top?'🔒':i+1}</span><span><b>${esc(L.t)}</b><small>${esc(L.blurb)}${i>d.top?` · unlock with ${LEVELS[i-1].need} wins at ${esc(LEVELS[i-1].t)}`:` · ${d.wins[i]} wins`}</small></span><span>${i<d.top?'✓':''}</span></button>`).join('')}</div>`,
 s=>s.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{d.lv=+b.dataset.lv;H.save();H.closeSheet();newRun(run?run.mode:'daily',d.lv);render()}))}
function howSheet(){const ex=(w,r)=>`<div class="ex" style="--n:5">${[...w].map((c,i)=>`<div class="hw-t ${r[i]||''} done" style="--i:0">${c}</div>`).join('')}</div>`;
 H.sheet(`<div class="hw-how"><h2 style="font-size:26px">How to Play Huddle Word</h2>
 <p>Guess the hidden football word. Type a real word and press Enter. The tiles change color to show how close you are.</p>
 ${ex('BLOCK','g')}<p><b>Green</b> means the letter is in the word and in the right spot.</p>
 ${ex('FIELD','by')}<p><b>Yellow</b> means the letter is in the word but in a different spot.</p>
 ${ex('SNAPS','bbbbb')}<p><b>Gray</b> means the letter is not in the word at all.</p>
 <p><b>Hard Mode:</b> green letters must stay in their spots and yellow letters must be used in every next guess.</p>
 <p><b>Coach's Hint</b> shows what the word means after your third guess. You can still win, but you lose the streak bonus XP.</p>
 <p><b>Levels:</b> Rookie, Starter, Pro, All-Pro and Hall of Fame. Win games to unlock the next one.</p></div>`)}

function onClick(e){const b=e.target.closest('button');if(!b||!el||!el.contains(b))return;
 if(b.dataset.k){key(b.dataset.k);return}
 if(b.dataset.mode){newRun(b.dataset.mode);render();return}
 const a=b.dataset.a;
 if(a=='levels')levelSheet();else if(a=='stats')statsSheet();else if(a=='how')howSheet();
 else if(a=='next'){newRun('practice',run.lv);render()}
 else if(a=='practice'){newRun('practice',run.lv);render()}
 else if(a=='hard'){const d=db();d.hard=!d.hard;H.save();run.hard=!!(LEVELS[run.lv].hard||d.hard);render()}
 else if(a=='hint'&&!run.done&&run.rows.length>=3){run.hint=true;saveDaily();b.disabled=true;b.textContent='Hint used';showHint();C.sfx('tap')}}
function onKey(e){if(!el||!run||e.metaKey||e.ctrlKey||e.altKey)return;if(document.querySelector('#sheet:not([hidden])'))return;
 const t=e.target;if(t&&(t.tagName=='INPUT'||t.tagName=='TEXTAREA'||t.tagName=='SELECT'))return;
 if(e.key=='Enter'){e.preventDefault();key('ENTER')}else if(e.key=='Backspace'){e.preventDefault();key('BACK')}else if(/^[a-z]$/i.test(e.key))key(e.key.toUpperCase())}
addEventListener('keydown',onKey);
let rsT=0;addEventListener('resize',()=>{clearTimeout(rsT);rsT=setTimeout(()=>{fit()},150)});

C.add({id:'hword',title:'Huddle Word',tag:'Guess the hidden football word. Green, yellow, gray.',c1:'#1f7a3a',c2:'#2fa84f',icon:ICON,
 progress:()=>{const d=db();return`${LEVELS[d.top].t} · Streak ${d.streak}`},
 open(root){el=root;el.addEventListener('click',onClick);const d=db();const dd=d.daily[d.lv];newRun(dd&&dd.date==dayKey()&&dd.done?'practice':'daily',d.lv);render()},
 leave(){if(el)el.removeEventListener('click',onClick);el=null}});

window.__hword={LEVELS,score,hardMiss,isWord,db,dailyWord,get run(){return run},key,newRun,render,L4,L5,L6,L7,TN};
})();

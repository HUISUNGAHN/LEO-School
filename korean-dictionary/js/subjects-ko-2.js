/* 특별 코스의 문제를 한국어로 옮긴다. 문제는 영어 틀로 만들어지므로 틀마다 한국어 틀을 짝지어 둔다.
   "영어 => 한국어" 한 줄이 한 틀이다. {}는 바뀌는 자리, (s)는 있어도 없어도 되는 글자이고, {0}은 첫째 자리의 값(이것도 옮긴다),
   {0c}는 화음 이름으로 옮긴 값이다. [은/는]처럼 적은 조사는 앞말의 받침에 맞춘다. */
const KO_WORDS = Object.fromEntries(`even=짝수|odd=홀수|acute=예각|right=직각|obtuse=둔각|straight=평각|reflex=우각|ones=일|tens=십|hundreds=백|thousands=천|ten thousands=만
litres=리터|litre=리터|hours=시간|hour=시간|minutes=분|minute=분|days=일|day=일|weeks=주|week=주|treble=높은음자리|bass=낮은음자리
whole note=온음표|half note=2분음표|quarter note=4분음표|eighth note=8분음표|sixteenth note=16분음표|whole rest=온쉼표|half rest=2분쉼표|quarter rest=4분쉼표|eighth rest=8분쉼표|sixteenth rest=16분쉼표|quarter=4분|eighth=8분
major=장|minor=단|whole step=온음|half step=반음|2nd=2도|3rd=3도|4th=4도|5th=5도|6th=6도|7th=7도|octave=옥타브
minor 2nd=단2도|major 2nd=장2도|minor 3rd=단3도|major 3rd=장3도|perfect 4th=완전4도|perfect 5th=완전5도|minor 6th=단6도|major 6th=장6도|minor 7th=단7도|major 7th=장7도
tonic=으뜸음|supertonic=위으뜸음|mediant=가온음|subdominant=버금딸림음|dominant=딸림음|submediant=버금가온음|leading note=이끎음|higher=높다|lower=낮다
root position=기본 위치|first inversion=첫째 자리바꿈|second inversion=둘째 자리바꿈|root=밑음|third=3음|fifth=5음
yes=네|no=아니요|light=밝은 색|dark=어두운 색|king=킹|queen=퀸|rook=룩|bishop=비숍|knight=나이트|pawn=폰|White=백|Black=흑|Red=빨강
yes, checkmate=네, 체크메이트예요|no, there is an escape=아니요, 벗어날 수 있어요|stalemate, a draw=스테일메이트, 무승부|checkmate=체크메이트|the game goes on=경기가 이어진다|they are equal=서로 같다
yes, Black wins=네, 검정이 이겼어요|no, Red can still move=아니요, 빨강이 더 둘 수 있어요|spades=스페이드|hearts=하트|diamonds=다이아몬드|clubs=클로버
a set=세트|a run=런|neither=둘 다 아님|set=세트|run=런|the discard pile=버린 더미|the stock=뽑는 더미|you=나|your opponent=상대|it is a tie=비김|nothing=없음
You hold=손에 든 카드|On the table=바닥의 멜드|Your hand=내 손패|Top of the discard pile=버린 더미의 맨 위|Your cards=내 카드|Opponent's cards=상대의 카드|castle on the king's side=킹 쪽 캐슬링|castle on the queen's side=퀸 쪽 캐슬링`.replace(/\n/g, '|').split('|').map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }));
const KO_CHORD = { major: '장3화음', minor: '단3화음', diminished: '감3화음', augmented: '증3화음', 'dominant 7th': '딸림7화음', 'major 7th': '장7화음', 'minor 7th': '단7화음', 'half-diminished 7th': '반감7화음' };
const KO_LINES = `Work out the answer => 답을 구하세요
Choose the right answer => 알맞은 답을 고르세요
You can type - for a minus sign. => 음수는 -를 붙여 쓰세요.
Start at {} and count on {} to reach {}. => {0}에서 {1}만큼 더 세면 {2}입니다.
Check with adding: {}. => 덧셈으로 확인합니다. {0}.
Which digit is in the {} place of {}? => {1}에서 {0}의 자리 숫자는 무엇인가요?
Count places from the right: ones, tens, hundreds, thousands. => 오른쪽부터 일, 십, 백, 천의 자리로 셉니다.
{} is greater than {}. => {0}[은/는] {1}보다 큽니다.
{} is less than {}. => {0}[은/는] {1}보다 작습니다.
{} is equal to {}. => {0}[과/와] {1}[은/는] 같습니다.
Round {} to the nearest {} => {0}[을/를] {1} 단위로 반올림하세요
{} lies between {} and {}. Halfway or more rounds up. => {0}[은/는] {1}[과/와] {2} 사이에 있습니다. 한가운데이거나 더 크면 올립니다.
Is {} even or odd? => {0}[은/는] 짝수인가요, 홀수인가요?
Look at the last digit, {}. 0, 2, 4, 6 and 8 are even. => 일의 자리 숫자 {0}[을/를] 봅니다. 0, 2, 4, 6, 8로 끝나면 짝수입니다.
Each step adds {}. => 매번 {0}[을/를] 더합니다.
Each step subtracts {}. => 매번 {0}[을/를] 뺍니다.
Double {} => {0}의 두 배
Half of {} => {0}의 절반
{}, so half is {}. => {0}이므로 절반은 {1}입니다.
{} groups of {} make {}. => {1}씩 {0}묶음은 {2}입니다.
Split it: {}, and {}. Then add. => 나누어 곱합니다. {0}, {1}. 그다음 더합니다.
What is the remainder of {}? => {0}의 나머지는 얼마인가요?
{}, and {} is left over. => {0}이고 {1}[이/가] 남습니다.
Which number is a factor of {}? => {0}의 약수는 어느 것인가요?
Which number is a multiple of {}? => {0}의 배수는 어느 것인가요?
{} with nothing left over. => {0}[으로/로] 나누어떨어집니다.
Which number is prime? => 소수(약수가 둘뿐인 수)는 어느 것인가요?
{} can only be divided by 1 and {}. => {0}[은/는] 1과 {1}[으로/로]만 나누어떨어집니다.
Multiply first: {}. Then add {}. => 곱셈을 먼저 합니다. {0}. 그다음 {1}[을/를] 더합니다.
Brackets first: {}. Then multiply by {}. => 괄호를 먼저 계산합니다. {0}. 그다음 {1}[을/를] 곱합니다.
The bottom was multiplied by {}, so multiply the top by {} too. => 분모에 {0}[을/를] 곱했으니 분자에도 {1}[을/를] 곱합니다.
Simplify {}/{} => {0}/{1}[을/를] 약분하세요
Simplify {} => {0}[을/를] 간단히 하세요
Divide top and bottom by {}. => 분자와 분모를 {0}[으로/로] 나눕니다.
Which fraction is larger, {} or {}? => {0}[과/와] {1} 가운데 더 큰 분수는 어느 것인가요?
With the same bottom they are {} and {}. => 통분하면 {0}[과/와] {1}입니다.
Add the tops and keep the bottom: {}. => 분모는 그대로 두고 분자끼리 더합니다. {0}.
Use the bottom {}: {}. => 분모를 {0}[으로/로] 통분합니다. {1}.
Multiply the tops and the bottoms: {}. => 분자끼리, 분모끼리 곱합니다. {0}.
Line up the decimal points first. => 먼저 소수점의 자리를 맞춥니다.
The digits move {} place(s) to the left. => 숫자가 왼쪽으로 {0}자리 옮겨 갑니다.
{} means {}, and {}. => {0}[은/는] {1}이고, {2}입니다.
What time is {} minutes after {}? => {1}에서 {0}분 뒤의 시각은 무엇인가요?
{} plus {} minutes is {}. => {0}에서 {1}분 뒤는 {2}입니다.
You pay {} for something that costs {}. How much change do you get? => {1}짜리 물건을 사고 {0}을 냈습니다. 거스름돈은 얼마인가요?
{} {} = ? {} => {0}{1} = ? {2}
1 {} = {} {}. => 1{0}[은/는] {1}{2}입니다.
Divide by {}, because 1 {} = {} {}. => 1{1}[이/가] {2}{3}이므로 {0}[으로/로] 나눕니다.
A rectangle is {} cm by {} cm. What is its perimeter in cm? => 가로 {0}cm, 세로 {1}cm인 직사각형의 둘레는 몇 cm인가요?
Add all four sides: {}. => 네 변을 모두 더합니다. {0}.
A rectangle is {} cm by {} cm. What is its area in cm²? => 가로 {0}cm, 세로 {1}cm인 직사각형의 넓이는 몇 cm²인가요?
Area = width × height = {}. => 넓이 = 가로 × 세로 = {0}.
A triangle has base {} cm and height {} cm. What is its area in cm²? => 밑변 {0}cm, 높이 {1}cm인 삼각형의 넓이는 몇 cm²인가요?
Area = base × height ÷ 2 = {}. => 넓이 = 밑변 × 높이 ÷ 2 = {0}.
A box is {} cm × {} cm × {} cm. What is its volume in cm³? => 가로 {0}cm, 세로 {1}cm, 높이 {2}cm인 상자의 부피는 몇 cm³인가요?
Volume = {}. => 부피 = {0}.
What kind of angle is {}? => {0}[은/는] 어떤 각인가요?
Acute is less than 90°, right is 90°, obtuse is between 90° and 180°, straight is 180°, reflex is more than 180°. => 예각은 90°보다 작고, 직각은 90°, 둔각은 90°와 180° 사이, 평각은 180°, 우각은 180°보다 큽니다.
Two angles of a triangle are {} and {}. What is the third, in degrees? => 삼각형의 두 각이 {0}[과/와] {1}입니다. 나머지 한 각은 몇 도인가요?
The three angles add up to 180°. => 세 각을 더하면 180°입니다.
On a number line, start at {} and move {} left. => 수직선의 {0}에서 왼쪽으로 {1}칸 갑니다.
Subtracting {} is the same as adding {}. => {0}[을/를] 빼는 것은 {1}[을/를] 더하는 것과 같습니다.
Same signs give a positive answer. => 부호가 같으면 답은 양수입니다.
Different signs give a negative answer. => 부호가 다르면 답은 음수입니다.
If {}, what is {}? => {0}일 때 {1}의 값은 얼마인가요?
Add the x terms, then add the numbers. => x가 있는 항끼리 더하고, 수끼리 더합니다.
{} and {}. What is x? => {0}이고 {1}일 때 x는 얼마인가요?
{}. What is x? => {0}일 때 x는 얼마인가요?
Subtract {} from both sides. => 양변에서 {0}[을/를] 뺍니다.
Divide both sides by {}. => 양변을 {0}[으로/로] 나눕니다.
Subtract {}: {}. Then divide by {}. => {0}[을/를] 빼면 {1}입니다. 그다음 {2}[으로/로] 나눕니다.
Move the x terms together: {}. => x가 있는 항을 한쪽으로 모읍니다. {0}.
Expand {} => {0}[을/를] 전개하세요
Multiply each term inside by {}. => 괄호 안의 모든 항에 {0}[을/를] 곱합니다.
Factorise {} => {0}[을/를] 인수분해하세요
Find two numbers that multiply to {} and add to {}: {} and {}. => 곱하면 {0}, 더하면 {1}[이/가] 되는 두 수는 {2}[과/와] {3}입니다.
{}. What are the solutions? => {0}의 해는 무엇인가요?
x = {} or {} => x = {0} 또는 {1}
It factorises to {}. => 인수분해하면 {0}입니다.
Any number to the power 1 is itself. => 어떤 수의 1제곱은 그 수 자신입니다.
Any non-zero number to the power 0 is 1. => 0이 아닌 수의 0제곱은 1입니다.
Multiplying: add the powers. => 곱할 때는 지수를 더합니다.
Dividing: subtract the powers. => 나눌 때는 지수를 뺍니다.
Power of a power: multiply the powers. => 거듭제곱의 거듭제곱은 지수를 곱합니다.
What is the mean of {}? => {0}의 평균은 얼마인가요?
The total is {}, and there are {} numbers: {}. => 합은 {0}이고 수는 {1}개입니다. {2}.
What is the median of {}? => {0}의 중앙값은 얼마인가요?
In order: {}. The median is in the middle. => 순서대로 놓으면 {0}입니다. 가운데 수가 중앙값입니다.
What is the mode of {}? => {0}의 최빈값은 얼마인가요?
{} appears most often. => {0}[이/가] 가장 많이 나옵니다.
What is the range of {}? => {0}의 범위는 얼마인가요?
Largest minus smallest: {}. => 가장 큰 수에서 가장 작은 수를 뺍니다. {0}.
A bag has {} red, {} blue and {} green balls. What is the probability of picking a red ball? => 주머니에 빨간 공 {0}개, 파란 공 {1}개, 초록 공 {2}개가 있습니다. 빨간 공을 꺼낼 확률은 얼마인가요?
{} of the {} balls are red: {}. => 공 {1}개 가운데 빨간 공이 {0}개입니다. {2}.
Share {} in the ratio {} : {}. How much is the first share? => {0}[을/를] {1} : {2}[으로/로] 나누면 앞의 몫은 얼마인가요?
There are {} parts, and each part is {}. {}. => 모두 {0}몫이고 한 몫은 {1}입니다. {2}.
A car travels {} km in {} hours. What is its speed in km/h? => 자동차가 {1}시간 동안 {0}km를 갔습니다. 속력은 시속 몇 km인가요?
Speed = distance ÷ time. => 속력 = 거리 ÷ 시간.
A car drives at {} km/h for {} hours. How many km does it go? => 자동차가 시속 {0}km로 {1}시간 달리면 몇 km를 가나요?
Distance = speed × time. => 거리 = 속력 × 시간.
How many hours does it take to go {} km at {} km/h? => 시속 {1}km로 {0}km를 가려면 몇 시간이 걸리나요?
Time = distance ÷ speed. => 시간 = 거리 ÷ 속력.
What is the slope of the line through {} and {}? => 두 점 {0}, {1}[을/를] 지나는 직선의 기울기는 얼마인가요?
Rise ÷ run = {}. => y의 변화량 ÷ x의 변화량 = {0}.
In {}, what is the slope? => {0}에서 기울기는 얼마인가요?
In {}, what is the y-intercept? => {0}에서 y절편은 얼마인가요?
In y = mx + c, m is the slope and c is the y-intercept. => y = mx + c에서 m은 기울기, c는 y절편입니다.
Add the equations: {}. => 두 식을 더하면 {0}입니다.
A right triangle has short sides {} and {}. How long is the longest side? => 직각삼각형의 짧은 두 변이 {0}[과/와] {1}입니다. 가장 긴 변의 길이는 얼마인가요?
A right triangle has longest side {} and one short side {}. How long is the other side? => 직각삼각형의 가장 긴 변이 {0}, 짧은 한 변이 {1}입니다. 나머지 한 변의 길이는 얼마인가요?
{}. sin rises from 0 to 1 between 0° and 90°, cos falls from 1 to 0, and tan = sin ÷ cos. => {0}. 0°에서 90°까지 sin은 0에서 1로 커지고, cos은 1에서 0으로 작아지며, tan = sin ÷ cos입니다.
{}, … What is term number {}? => {0}, …에서 {1}번째 항은 얼마인가요?
Term n = first + (n − 1) × step = {}. => n번째 항 = 첫째 항 + (n − 1) × 공차 = {0}.
Multiply by {} each time: {}. => 매번 {0}[을/를] 곱합니다. {1}.
Differentiate {} => {0}[을/를] 미분하세요
Multiply by the power and lower the power by 1. => 지수를 앞에 곱하고 지수를 1 줄입니다.
Integrate {} => {0}[을/를] 적분하세요
Raise the power by 1 to {}, then divide by {}. => 지수를 1 늘려 {0}[으로/로] 만들고 {1}[으로/로] 나눕니다.
Which letter is {} step(s) above {}? => {1}에서 {0}음 위로 가면 어떤 음인가요?
Which letter is {} step(s) below {}? => {1}에서 {0}음 아래로 가면 어떤 음인가요?
Going up: A B C D E F G, then A again. => 올라갈 때는 A B C D E F G, 그다음 다시 A입니다.
Which note is this? => 이 음은 무엇인가요?
The bottom line of the {} staff is {}. Count one letter for each line and space. => {0} 오선의 맨 아랫줄은 {1}입니다. 줄과 칸마다 글자를 하나씩 셉니다.
Which key is marked? => 표시된 건반은 무엇인가요?
C is just left of each group of two black keys. => C는 검은건반 두 개짜리 묶음의 바로 왼쪽입니다.
How long is a dotted {} in 4/4 time? => 4/4박자에서 점{0}의 길이는 얼마인가요?
How long is a {} in 4/4 time? => 4/4박자에서 {0}의 길이는 얼마인가요?
1 1/2 beat(s) => 1과 1/2박
{} beat(s) => {0}박
A {} lasts {}. A dot adds half as much again. => {0}[은/는] {1}입니다. 점은 그 절반을 더합니다.
A {} lasts {}. Its rest is the same length. => {0}[은/는] {1}입니다. 쉼표의 길이도 같습니다.
A {} lasts {}. => {0}[은/는] {1}입니다.
What is this note called? => 이 음표의 이름은 무엇인가요?
This is a {}. It lasts {} in 4/4. => 이것은 {0}입니다. 4/4박자에서 {1}입니다.
How many beats in total? => 모두 몇 박인가요?
How many main beats does a bar of {}/8 have? => {0}/8박자의 한 마디에는 큰 박이 몇 개 있나요?
Eighth notes go in groups of three: {}. => 8분음표가 세 개씩 묶입니다. {0}.
How many eighth notes fill one bar of {}/8? => {0}/8박자의 한 마디에는 8분음표가 몇 개 들어가나요?
The top number counts, and the 8 means eighth notes. => 위의 수는 개수이고, 8은 8분음표를 뜻합니다.
How many {} notes fill one bar of {}/4? => {1}/4박자의 한 마디에는 {0}음표가 몇 개 들어가나요?
{}/4 has {} beats, and a quarter note is one beat. => {0}/4박자는 {1}박이고, 4분음표가 한 박입니다.
{}/4 has {} beats, and two eighth notes make one beat. => {0}/4박자는 {1}박이고, 8분음표 두 개가 한 박입니다.
A bar of {}/4 has one {}. How many more beats are needed? => {0}/4박자의 한 마디에 {1}[이/가] 하나 있습니다. 몇 박이 더 필요한가요?
A {} is tied to an {}. How long does it sound? => {0}[을/를] {1}[과/와] 붙임줄로 이었습니다. 몇 박 동안 소리가 나나요?
A {} is tied to a {}. How long does it sound? => {0}[을/를] {1}[과/와] 붙임줄로 이었습니다. 몇 박 동안 소리가 나나요?
A tie joins them into one sound: {}. => 붙임줄은 두 음을 한 소리로 잇습니다. {0}.
What do you call the note one semitone below {}, using the same letter? => {0}보다 반음 낮은 음을 같은 글자로 어떻게 적나요?
What do you call the note one semitone above {}, using the same letter? => {0}보다 반음 높은 음을 같은 글자로 어떻게 적나요?
A flat lowers a note by one semitone. => 내림표는 음을 반음 내립니다.
A sharp raises a note by one semitone. => 올림표는 음을 반음 올립니다.
Which note sounds the same as {}? => {0}[과/와] 소리가 같은 음은 무엇인가요?
{} and {} are the same key on the piano. => {0}[과/와] {1}[은/는] 피아노에서 같은 건반입니다.
How many semitones are there from {} up to the next {}? => {0}에서 바로 위의 {1}까지 반음이 몇 개인가요?
Count every key, black and white. E to F and B to C are only one semitone. => 검은건반과 흰건반을 모두 셉니다. E와 F, B와 C 사이는 반음입니다.
Which note is missing from {} major?  {} => {0} 장음계에서 빠진 음은 무엇인가요?  {1}
Which note is missing from {} natural minor?  {} => {0} 자연 단음계에서 빠진 음은 무엇인가요?  {1}
Which note is missing from {} harmonic minor?  {} => {0} 화성 단음계에서 빠진 음은 무엇인가요?  {1}
What is the relative minor of {} major? => {0} 장조의 나란한 단조는 무엇인가요?
What is the relative major of {} minor? => {0} 단조의 나란한 장조는 무엇인가요?
Count up to the 6th note of the major scale. => 장음계의 여섯째 음을 찾습니다.
Count up to the 3rd note of the minor scale. => 단음계의 셋째 음을 찾습니다.
How many sharps are in the key of {} major? => {0} 장조에는 올림표가 몇 개 붙나요?
How many flats are in the key of {} major? => {0} 장조에는 내림표가 몇 개 붙나요?
{} major has {}. => {0} 장조의 조표는 {1}입니다.
Which major key has {} sharp(s)? => 올림표가 {0}개 붙는 장조는 무엇인가요?
Which major key has {} flat(s)? => 내림표가 {0}개 붙는 장조는 무엇인가요?
{} belongs to {} major. => 조표가 {0}이면 {1} 장조입니다.
What is note {} of a major scale called? => 장음계의 {0}번째 음을 무엇이라고 하나요?
What is the {} of {} major? => {1} 장조의 {0}[은/는] 무엇인가요?
The {} is note {}. {} major: {}. => {0}[은/는] {1}번째 음입니다. {2} 장음계: {3}.
Which note of {} major is NOT in the {} major pentatonic scale? => {0} 장음계의 음 가운데 {1} 장조 5음 음계에 들지 않는 음은 무엇인가요?
The pentatonic leaves out notes 4 and 7: {}. => 5음 음계는 넷째 음과 일곱째 음을 뺍니다. {0}.
Which step is missing from the major scale?  {} => 장음계에서 빠진 간격은 무엇인가요?  {0}
Whole, whole, half, whole, whole, whole, half. => 온음, 온음, 반음, 온음, 온음, 온음, 반음입니다. W는 온음, H는 반음입니다.
How far is it from {} up to {}? => {0}에서 위의 {1}까지는 몇 도인가요?
Count both notes: C to E is C, D, E, so it is a 3rd. => 두 음을 모두 셉니다. C에서 E까지는 C, D, E이므로 3도입니다.
What is the interval from {} up to {}? => {0}에서 위의 {1}까지의 음정은 무엇인가요?
It spans {} semitone(s), which is a {}. => 반음 {0}개이므로 {1}입니다.
How many semitones are in an {}? => {0}[은/는] 반음이 몇 개인가요?
How many semitones are in a {}? => {0}[은/는] 반음이 몇 개인가요?
{} = {} semitone(s). => {0} = 반음 {1}개.
Listen. Is the second note higher or lower? => 들어 보세요. 둘째 음은 더 높나요, 낮나요?
The second note is {} semitone(s) higher. => 둘째 음이 반음 {0}개만큼 높습니다.
The second note is {} semitone(s) lower. => 둘째 음이 반음 {0}개만큼 낮습니다.
Listen. Is this chord major or minor? => 들어 보세요. 이 화음은 장화음인가요, 단화음인가요?
Major sounds bright, minor sounds darker. The middle note is one semitone lower in a minor chord. => 장화음은 밝고 단화음은 어둡게 들립니다. 단화음은 가운데 음이 반음 낮습니다.
Listen. Which interval do you hear? => 들어 보세요. 어떤 음정인가요?
It is {} semitone(s) wide. => 반음 {0}개만큼 떨어져 있습니다.
Which notes make a {} {} chord? => {0} {1c}[을/를] 이루는 음은 무엇인가요?
Semitones above the root: {}. => 밑음에서 센 반음의 수: {0}.
What kind of chord is {}? => {0}[은/는] 어떤 화음인가요?
{} to {} is {} semitones, and {} to {} is {}. => {0}에서 {1}까지는 반음 {2}개, {3}에서 {4}까지는 {5}개입니다.
A {} {} chord is played, from the bottom, as {}. Which position is it in? => {0} {1c}[을/를] 아래부터 {2}[으로/로] 쳤습니다. 어떤 위치인가요?
The lowest note is {}, the {} of the chord. => 가장 낮은 음은 {0}이고, 이 화음의 {1}입니다.
What is chord {} in {} major? => {1} 장조의 {0}도 화음은 무엇인가요?
Count to note {} of the scale: {}. => 음계의 {0}번째 음을 찾습니다. {1}.
Transpose {} up by a {}. Which note do you get? => {0}[을/를] {1} 위로 옮기면 어떤 음이 되나요?
{} semitone(s) above {} is {}. => {1}에서 반음 {0}개 위는 {2}입니다.
{} major: {}. => {0} 장음계: {1}.
{} natural minor: {}. => {0} 자연 단음계: {1}.
{} harmonic minor: {}. => {0} 화성 단음계: {1}.
What does this mean? => 무슨 뜻인가요?
Which one is described here? => 무엇을 설명한 말인가요?
Which family does it belong to? => 어느 갈래의 악기인가요?
Which instrument belongs to this family? => 이 갈래에 드는 악기는 무엇인가요?
What is this cadence called? => 이 마침꼴의 이름은 무엇인가요?
Which chords make this cadence? => 어떤 화음으로 이루어지나요?
Which work did this composer write? => 이 작곡가의 작품은 무엇인가요?
Who wrote this work? => 이 작품을 쓴 사람은 누구인가요?
Which period does this composer belong to? => 어느 시대의 작곡가인가요?
Which composer belongs to this period? => 이 시대의 작곡가는 누구인가요?
{} to move. {} => {0} 차례입니다. {1}
Tap the square => 이 칸을 누르세요
{}: column {}, row {}. => {0}: 세로줄 {1}, 가로줄 {2}.
Which square is marked? => 표시된 칸은 어디인가요?
Letters run from left to right, numbers from bottom to top. => 글자는 왼쪽에서 오른쪽으로, 숫자는 아래에서 위로 갑니다.
What colour is {}? => {0}[은/는] 어떤 색 칸인가요?
a1 is dark and h1 is light. The colours take turns. => a1은 어둡고 h1은 밝습니다. 색이 번갈아 나옵니다.
At the start of the game, which piece stands on {}? => 경기를 시작할 때 {0}에는 어떤 기물이 있나요?
Back row from a to h: rook, knight, bishop, queen, king, bishop, knight, rook. Pawns stand in front. => 뒷줄은 a부터 h까지 룩, 나이트, 비숍, 퀸, 킹, 비숍, 나이트, 룩입니다. 폰은 그 앞줄에 섭니다.
It can go to {} and more. => {0} 등으로 갈 수 있습니다.
It can go to {}. => 갈 수 있는 칸: {0}.
Tap a square the marked man can move to => 표시된 말이 갈 수 있는 칸을 누르세요
Tap a square the marked king can move to => 표시된 왕이 갈 수 있는 칸을 누르세요
Tap a square the {} can move to => {0}[이/가] 갈 수 있는 칸을 누르세요
Which square can the {} on {} move to? => {1}에 있는 {0}[은/는] 어느 칸으로 갈 수 있나요?
Tap a piece the pawn can capture => 폰이 잡을 수 있는 기물을 누르세요
Pawns capture one square diagonally forward, not straight ahead. => 폰은 바로 앞이 아니라 대각선 앞 한 칸을 잡습니다.
From its first row a pawn may move one or two squares. => 처음 있던 줄에서 폰은 한 칸이나 두 칸 갈 수 있습니다.
A pawn moves one square forward. => 폰은 앞으로 한 칸 갑니다.
Is {}'s king in check? => {0}의 킹은 체크 상태인가요?
An enemy piece attacks the king. => 상대 기물이 킹을 공격합니다.
No enemy piece attacks the king. => 킹을 공격하는 상대 기물이 없습니다.
{} is in check. Is it checkmate? => {0}[이/가] 체크를 받았습니다. 체크메이트인가요?
One escape is {}. => 벗어나는 수의 예: {0}.
The king is attacked and there is no legal move. => 킹이 공격받고 있고 둘 수 있는 수가 없습니다.
What is the result? => 결과는 무엇인가요?
{} is not in check but has no legal move, so the game is a draw. => {0}[은/는] 체크가 아니지만 둘 수가 없으므로 무승부입니다.
The king is attacked and cannot escape. => 킹이 공격받고 있고 벗어날 수 없습니다.
There is no check and no legal move. => 체크가 아니고 둘 수도 없습니다.
There is still a legal move, such as {}. => 아직 둘 수가 있습니다. 예: {0}.
{} is in check. Which move gets out of check? => {0}[이/가] 체크를 받았습니다. 어떤 수로 벗어나나요?
Legal moves: {}. => 둘 수 있는 수: {0}.
Where can the {} on {} go? => {1}에 있는 {0}[은/는] 어디로 갈 수 있나요?
Its legal squares are {}. => 갈 수 있는 칸: {0}.
The king and rook have not moved. Can White castle on the king's side now? => 킹과 룩은 움직인 적이 없습니다. 백은 지금 킹 쪽으로 캐슬링할 수 있나요?
The king and rook have not moved. Can White castle on the queen's side now? => 킹과 룩은 움직인 적이 없습니다. 백은 지금 퀸 쪽으로 캐슬링할 수 있나요?
The path is clear and the king crosses no attacked square. => 길이 비어 있고 킹이 공격받는 칸을 지나지 않습니다.
A piece stands between the king and the rook. => 킹과 룩 사이에 기물이 있습니다.
The king would pass over an attacked square. => 킹이 공격받는 칸을 지나게 됩니다.
A king in check may not castle. => 체크를 받은 킹은 캐슬링할 수 없습니다.
Tap a square where the marked pawn becomes a new piece => 표시된 폰이 승진하는 칸을 누르세요
A pawn that reaches the last row becomes a queen, rook, bishop or knight. => 마지막 줄에 닿은 폰은 퀸, 룩, 비숍, 나이트 가운데 하나가 됩니다.
Black just moved a pawn from {} to {}. Tap where White's pawn lands when it captures en passant => 흑이 방금 폰을 {0}에서 {1}[으로/로] 옮겼습니다. 백의 폰이 앙파상으로 잡고 서는 칸을 누르세요
Capture as if the pawn had moved only one square. You may do it only on the very next move. => 상대 폰이 한 칸만 간 것처럼 잡습니다. 바로 다음 수에만 할 수 있습니다.
How many points are a {} and a {} worth together? => {0}[과/와] {1}[을/를] 더하면 몇 점인가요?
How many points is a {} worth? => {0}[은/는] 몇 점인가요?
Pawn 1, knight 3, bishop 3, rook 5, queen 9. => 폰 1점, 나이트 3점, 비숍 3점, 룩 5점, 퀸 9점입니다.
Who has more points on the board? => 판 위의 점수는 누가 더 많나요?
White has {} points and Black has {}. => 백은 {0}점, 흑은 {1}점입니다.
Tap a piece that can be captured => 잡을 수 있는 기물을 누르세요
Captures: {}. => 잡는 수: {0}.
Which move wins the most? => 가장 많이 얻는 수는 무엇인가요?
{} comes out best after the captures. => 서로 잡고 난 뒤 {0}[이/가] 가장 좋습니다.
{} captures a {} and comes out best. => {0}[은/는] {1}[을/를] 잡으며 가장 좋은 결과를 냅니다.
Find checkmate in one => 한 수 만에 체크메이트하는 수를 찾으세요
{} or {} is checkmate. => {0} 또는 {1}[이/가] 체크메이트입니다.
{} is checkmate. => {0}[이/가] 체크메이트입니다.
Which {} move safely attacks two pieces at once? => {0}[으로/로] 두 기물을 안전하게 한꺼번에 공격하는 수는 무엇인가요?
{} is a fork: Black can save only one piece. => {0}[은/는] 포크입니다. 흑은 기물 하나만 구할 수 있습니다.
Which move is best? => 가장 좋은 수는 무엇인가요?
Looking four moves ahead, {} is clearly best. => 네 수 앞을 내다보면 {0}[이/가] 뚜렷이 가장 좋습니다.
Looking three moves ahead, {} is clearly best. => 세 수 앞을 내다보면 {0}[이/가] 뚜렷이 가장 좋습니다.
How do you write this move: {}? => 이 수를 어떻게 적나요? {0}
It jumps from {}. => 뛰는 길: {0}.
K king, Q queen, R rook, B bishop, N knight, no letter for a pawn. x captures, + check, # checkmate. => K 킹, Q 퀸, R 룩, B 비숍, N 나이트이고 폰은 글자가 없습니다. x는 잡기, +는 체크, #은 체크메이트입니다.
The white king is far away. Can the black king catch the pawn? => 백의 킹은 멀리 있습니다. 흑의 킹이 폰을 따라잡을 수 있나요?
The pawn needs {} moves to promote. The king needs {} to reach {}. => 폰이 승진하려면 {0}수, 킹이 {2}에 닿으려면 {1}수가 필요합니다.
Can White still win with the pieces shown? => 이 기물로 백이 아직 이길 수 있나요?
A king with only a bishop or a knight can never give mate. A rook, a queen or a pawn that promotes can win. => 킹과 비숍 하나, 킹과 나이트 하나로는 메이트할 수 없습니다. 룩, 퀸, 승진할 폰이 있으면 이길 수 있습니다.
Can a piece ever stand on the marked square, {}? => 표시된 칸 {0}에 말이 설 수 있나요?
Only the dark squares are used. => 어두운 칸만 씁니다.
A king moves one square diagonally, forwards or backwards. => 왕은 앞이나 뒤로, 대각선으로 한 칸 갑니다.
A man moves one square diagonally forward. => 말은 대각선 앞으로 한 칸 갑니다.
Must Red capture now? => 빨강은 지금 꼭 잡아야 하나요?
A jump is possible, so it must be taken: {}. => 잡을 수 있으므로 꼭 잡아야 합니다. {0}.
No jump is possible, so Red may move freely. => 잡을 수 있는 말이 없으므로 자유롭게 둘 수 있습니다.
Tap a red piece that can capture => 잡을 수 있는 빨간 말을 누르세요
Pieces that can jump: {}. => 뛰어넘을 수 있는 말: {0}.
The marked piece captures. Tap the square where its turn ends => 표시된 말이 잡습니다. 차례가 끝나는 칸을 누르세요
What is the most pieces Red can capture in this turn? => 빨강이 이번 차례에 가장 많이 잡으면 몇 개인가요?
Follow the jump from {}. => 뛰는 길을 따라가 보세요. {0}.
Tap a square where the marked man becomes a king => 표시된 말이 왕이 되는 칸을 누르세요
A man is crowned when it reaches the far row. => 말은 맨 끝줄에 닿으면 왕이 됩니다.
Who has more pieces? => 누가 말이 더 많나요?
Red has {}, Black has {}. => 빨강은 {0}개, 검정은 {1}개입니다.
How many red pieces can move this turn? => 이번 차례에 움직일 수 있는 빨간 말은 몇 개인가요?
They stand on {}. Remember: a jump is forced. => 움직일 수 있는 말: {0}. 잡을 수 있으면 꼭 잡아야 합니다.
They stand on {}. => 움직일 수 있는 말: {0}.
Is the game over? => 경기가 끝났나요?
Red can still play {}. => 빨강은 아직 둘 수 있습니다. {0}.
Red has a piece but no legal move, so Red loses. => 빨강은 말이 있지만 둘 수가 없으므로 집니다.
Which move does not lose a piece? => 말을 잃지 않는 수는 무엇인가요?
The other choices let Black win a piece or more. {} does not. => 다른 수를 두면 검정이 말을 하나 이상 잡습니다. {0}[은/는] 그렇지 않습니다.
Which suit is this card? => 이 카드의 무늬는 무엇인가요?
♠ spades, ♥ hearts, ♦ diamonds, ♣ clubs. => ♠ 스페이드, ♥ 하트, ♦ 다이아몬드, ♣ 클로버.
Which card comes just after {}? => {0} 바로 다음 카드는 무엇인가요?
Which card comes just before {}? => {0} 바로 앞 카드는 무엇인가요?
A 2 3 4 5 6 7 8 9 10 J Q K. The ace is low. => A 2 3 4 5 6 7 8 9 10 J Q K. 에이스가 가장 낮습니다.
How many points are these cards worth? => 이 카드들은 모두 몇 점인가요?
How many points is this card worth? => 이 카드는 몇 점인가요?
Ace is 1. J, Q and K are 10. Other cards count their number. => 에이스는 1점, J와 Q와 K는 10점, 다른 카드는 적힌 수만큼입니다.
What do these cards make? => 이 카드들은 무엇을 이루나요?
Do these cards make a set? => 이 카드들은 세트인가요?
Do these cards make a run? => 이 카드들은 런인가요?
The cards have the same rank and different suits: a set. => 숫자가 같고 무늬가 다르므로 세트입니다.
The cards are in order in one suit: a run. => 한 무늬로 이어지므로 런입니다.
The cards are in order, but not all in the same suit. => 숫자는 이어지지만 무늬가 모두 같지는 않습니다.
One number is missing, so the cards are not in order. => 가운데 숫자가 빠져서 이어지지 않습니다.
One card has a different rank. => 숫자가 다른 카드가 한 장 있습니다.
The ace is low here, so Q K A is not a run. => 여기서는 에이스가 낮으므로 Q K A는 런이 아닙니다.
Which card completes a meld? => 어떤 카드가 있으면 멜드가 완성되나요?
{} is a set. => {0}: 세트입니다.
{} is a run. => {0}: 런입니다.
Which card can you add to this meld? => 이 멜드에 붙일 수 있는 카드는 무엇인가요?
Cards that fit: {}. => 어울리는 카드: {0}.
After laying down every meld you can, how many points are left? => 멜드를 모두 내려놓으면 몇 점이 남나요?
Lay down {}. Left: {}. => 내려놓을 멜드: {0}. 남는 카드: {1}.
How many separate melds can you lay down from this hand? => 이 손패에서 멜드를 몇 개 내려놓을 수 있나요?
There is no set and no run here. => 세트도 런도 없습니다.
You must discard one card. Which helps you least? => 한 장을 버려야 합니다. 가장 도움이 안 되는 카드는 무엇인가요?
{} fits no pair and no run, and it costs {} points. => {0}: 어느 카드와도 어울리지 않고 {1}점이나 됩니다.
No melds are on the table. Where should you draw from? => 바닥에 멜드가 없습니다. 어디에서 뽑아야 하나요?
{} completes a meld. => {0}[이/가] 있으면 멜드가 완성됩니다.
{} makes no meld, so take an unknown card from the stock. => {0}[으로/로]는 멜드가 되지 않으니 뽑는 더미에서 새 카드를 가져옵니다.
The stock is empty, so the lower total wins. Who wins? => 뽑는 더미가 비어서 점수가 낮은 사람이 이깁니다. 누가 이기나요?
You have {} points and your opponent has {}. => 나는 {0}점, 상대는 {1}점입니다.
How many different cards would complete a meld? => 멜드를 완성하는 카드는 모두 몇 장인가요?
These work: {}. => 쓸 수 있는 카드: {0}.
{}% of {} => {1}의 {0}%
{}/{} of {} => {2}의 {0}/{1}
{}, then {}. => {0}, 그다음 {1}.
{}, and {}. => {0}이고 {1}입니다.
{} from {} captures on {}, becoming a {} => {1}의 {0}[이/가] {2}에서 잡고 {3}[이/가] 된다
{} from {} to {}, becoming a {} => {1}의 {0}[이/가] {2}[으로/로] 가서 {3}[이/가] 된다
{} from {} captures on {} => {1}의 {0}[이/가] {2}에서 잡는다
{} from {} to {} => {1}의 {0}[이/가] {2}[으로/로] 간다
{} major => {0} 장조
{} minor => {0} 단조`;

/* 낱말과 뜻 목록. 앞 칸을 비우면 원래 말을 그대로 쓴다. */
const KO_FACTS = {
  tempo: '=아주 느리게|=느리게|=걷는 빠르기로|=보통 빠르기로|=빠르고 활기차게|=아주 빠르게|=점점 빠르게|=점점 느리게|=본디 빠르기로',
  dynamics: '=아주 여리게|=여리게|=조금 여리게|=조금 세게|=세게|=아주 세게|=점점 세게|=점점 여리게|=갑자기 특히 세게',
  terms: '=부드럽게 이어서|=짧게 끊어서|=달콤하게|=노래하듯이|=처음부터|=끝|=조금씩|=아주, 매우|=움직임 있게|=모두 함께',
  family: '바이올린=현악기|첼로=현악기|더블 베이스=현악기|비올라=현악기|플루트=목관 악기|클라리넷=목관 악기|오보에=목관 악기|바순=목관 악기|트럼펫=금관 악기|트롬본=금관 악기|튜바=금관 악기|호른=금관 악기|팀파니=타악기|작은북=타악기|실로폰=타악기|트라이앵글=타악기',
  voice: '소프라노=가장 높은 여자 목소리|알토=낮은 여자 목소리|테너=높은 남자 목소리|바리톤=중간 남자 목소리|베이스=가장 낮은 남자 목소리|합창단=여럿이 모여 노래하는 무리|이중주(이중창)=두 사람이 함께 하는 음악|아카펠라=악기 없이 부르는 노래',
  composer: '요한 제바스티안 바흐=평균율 클라비어곡집|안토니오 비발디=사계|게오르크 프리드리히 헨델=메시아|볼프강 아마데우스 모차르트=마술피리|루트비히 판 베토벤=월광 소나타|표트르 차이콥스키=백조의 호수|클로드 드뷔시=달빛|구스타브 홀스트=행성|주세페 베르디=라 트라비아타|조지 거슈윈=랩소디 인 블루|에드바르 그리그=페르 귄트|모리스 라벨=볼레로',
  period: '바흐=바로크|비발디=바로크|헨델=바로크|하이든=고전|모차르트=고전|쇼팽=낭만|브람스=낭만|차이콥스키=낭만|스트라빈스키=20세기|버르토크=20세기|쇼스타코비치=20세기',
  form: '두도막 형식=A B|세도막 형식=A B A|론도 형식=A B A C A|주제와 변주=한 가락을 여러 번 바꾸어 연주한다|푸가=같은 주제로 성부가 하나씩 들어온다|카논=모든 성부가 같은 가락을 시간을 두고 따라 한다|교향곡=흔히 네 악장으로 된 큰 관현악곡|협주곡=독주자와 관현악단이 함께 하는 곡|오페라=노래로 이루어진 극',
  symbol: '=올림표: 반음 올린다|=내림표: 반음 내린다|=제자리표: 올림표와 내림표를 없앤다|=악센트: 그 음을 더 세게|음표 위의 점=스타카토: 짧게 끊는다|음표 뒤의 점=점: 길이의 절반을 더한다|=도돌이표: 그 사이를 되풀이한다|=한 옥타브 높게 연주한다',
  cadence: 'V에서 I로=정격 마침(바른마침)|IV에서 I로=변격 마침(벗어난마침)|I에서 V로=반마침|V에서 vi로=거짓마침',
  chterm: '포크=한 기물이 둘 이상을 한꺼번에 공격한다|핀=움직이면 뒤의 더 귀한 기물이 드러나 움직이지 못한다|스큐어=귀한 기물이 비켜서면 그 뒤의 기물이 드러난다|디스커버드 어택=한 기물이 비켜나며 다른 기물의 공격이 열린다|더블 체크=두 기물이 한꺼번에 체크한다|희생=더 좋은 것을 얻으려고 일부러 기물을 내준다|추크츠방=어떤 수를 두어도 형세가 나빠진다|템포=얻거나 잃은 시간으로 보는 한 수',
  chdraw: '스테일메이트=둘 수가 없지만 킹이 체크가 아니다|3회 동형 반복=같은 판이 세 번 나온다|50수 규칙=양쪽이 50수씩 두는 동안 잡은 기물도 움직인 폰도 없다|기물 부족=양쪽 모두 메이트할 기물이 모자란다|합의 무승부=두 사람이 그만두기로 한다|퍼페추얼 체크=한쪽이 끝없이 체크할 수 있다',
  chopen: '이탈리안 게임=|루이 로페즈=|시실리안 디펜스=|프렌치 디펜스=|카로칸 디펜스=|퀸스 갬빗=|잉글리시 오프닝=|스칸디나비안 디펜스=|킹스 갬빗=|더치 디펜스=',
  chplan: '중앙 차지하기=폰과 기물을 e4, d4, e5, d5 가까이에 둔다|기물 내보내기=나이트와 비숍을 일찍 꺼낸다|일찍 캐슬링하기=킹을 안전한 곳으로 옮긴다|룩 잇기=두 룩 사이의 뒷줄을 비운다|퀸은 천천히 내기=일찍 나온 퀸은 쫓기며 시간을 잃는다|열린 줄 차지하기=폰이 없는 세로줄에 룩을 놓는다|겹친 폰 피하기=한 세로줄의 두 폰은 서로 지켜 주지 못한다',
  chend: '오퍼지션=두 킹이 한 칸을 사이에 두고 마주 선다|통과한 폰=앞길을 막을 상대 폰이 없다|승진=폰이 마지막 줄에서 새 기물이 된다|폰의 정사각형=킹이 폰을 따라잡을지 빨리 아는 방법|루세나 포지션=이기는 룩 종반으로 이름난 모양|필리도르 포지션=비기는 룩 종반으로 이름난 모양|백랭크 메이트=자기 폰에 갇힌 킹이 룩이나 퀸에게 메이트된다',
  ckrule: '말=대각선 앞으로 한 칸 간다|왕=대각선으로 어느 쪽이든 한 칸 간다|뛰어넘기=상대 말을 넘어 그 뒤의 빈칸에 선다|강제 잡기=잡을 수 있으면 꼭 잡아야 한다|이어 뛰기=같은 말로 뛸 수 있을 때까지 계속 뛴다|왕 되기=맨 끝줄에 닿은 말이 왕이 된다|승리=상대에게 말이 없거나 둘 수가 없다|어두운 칸=경기에 쓰는 하나뿐인 칸',
  ckplan: '뒷줄 지키기=상대 말이 왕이 되는 것을 막는다|중앙 차지하기=그곳의 말은 갈 곳이 더 많다|앞설 때 맞바꾸기=말이 적을수록 한 개 앞선 것이 커진다|모여서 움직이기=서로 받쳐 주는 말은 잡기 어렵다|하나 주고 둘 잡기=말을 내주고 이어 뛰기로 더 얻는다|일찍 왕 만들기=왕은 뒤로도 가므로 강하다|두기 전에 살피기=내 수로 상대가 잡을 수 있게 되는지 본다',
  rmrule: '세트=숫자가 같은 카드 서너 장|런=같은 무늬로 이어지는 카드 세 장 이상|멜드=바닥에 내려놓은 세트나 런|붙이기=바닥의 멜드에 카드를 더한다|뽑는 더미=뒤집어 놓고 한 장씩 뽑는 더미|버린 더미=차례 끝에 카드를 앞면으로 버리는 더미|데드우드=어느 멜드에도 들지 않고 손에 남은 카드|나기=마지막 카드까지 모두 없앤다',
  rmplan: '가운데 숫자 남기기=5, 6, 7, 8은 더 많은 런에 들어간다|높은 카드 먼저 버리기=지면 점수를 가장 많이 잃는다|버린 카드 살피기=상대에게 필요 없는 카드를 알 수 있다|같은 숫자 두 장 남기기=한 장만 더 있으면 세트가 된다|상대 돕지 않기=바닥의 멜드에 붙는 카드를 버리지 않는다|열어 두기=세트도 런도 될 수 있는 카드를 남긴다',
};

const josaFix = s => s.replace(/(\S*?)\[([^\]/]+)\/([^\]]+)\]/g, (_, w, a, b) => {
  const c = w.replace(/(\d+)\/\d+$/, '$1').   // 분수는 분자를 나중에 읽는다
    replace(/[^0-9A-Za-z가-힣♯♭²³⁰-⁹°%⚀-⚅♠♥♦♣]/g, '').at(-1) || '', n = c.charCodeAt(0) - 44032;
  const last = n >= 0 && n < 11172 ? n % 28 : { 0: 1, 1: 8, 3: 1, 6: 1, 7: 8, 8: 8, '♭': 1, '²': 1, '³': 1, g: 1 }[c] || ('⁰⁴⁵⁶⁷⁸⁹'.includes(c) && c ? 1 : 0);
  return w + (last && !(a === '으로' && last === 8) ? a : b);
});
const KO_RULES = KO_LINES.split('\n').map(l => { const i = l.indexOf(' => '), a = l.slice(0, i), b = l.slice(i + 4); return { re: a.includes('{}') || a.includes('(s)') ? new RegExp('^' + a.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\\\(s\\\)/g, 's?').replace(/\{\}/g, '(.+?)') + '$') : null, a, b }; });
const KO_EXACT = new Map(KO_RULES.filter(r => !r.re).map(r => [r.a, r.b]));
const KO_TERMS = RegExp(`\\b(${['whole', 'half', 'quarter', 'eighth', 'sixteenth'].map(x => x + ' note').join('|')}|supertonic|subdominant|submediant|tonic|mediant|dominant|leading note)\\b`, 'g');
function toKo(s, depth = 0) {
  if (typeof s !== 'string' || !/[A-Za-z£]/.test(s)) return s;
  if (KO_EXACT.has(s)) return KO_EXACT.get(s);
  if (KO_WORDS[s]) return KO_WORDS[s];
  const low = s[0].toLowerCase() + s.slice(1); if (/ \d[a-z]{2}$|^octave$/.test(low) && KO_WORDS[low]) return KO_WORDS[low];
  if (/^£[\d.]+$/.test(s)) return Math.round(s.slice(1) * 1000).toLocaleString() + '원';
  if (/^£/.test(s)) return s.replace(/£[\d.]*\d/g, x => toKo(x));
  if (depth < 4) for (const { re, b } of KO_RULES) {
    const m = re?.exec(s); if (!m) continue;
    return josaFix(b.replace(/\{(\d)(c?)\}/g, (_, i, c) => c ? KO_CHORD[m[+i + 1]] : toKo(m[+i + 1], depth + 1)));
  }
  return s.replace(KO_TERMS, x => KO_WORDS[x]).replace(/([A-H]?[a-h]\d) to (?=[a-h]\d)/g, '$1에서 ').replace(/([0-9JQKA][♠♥♦♣]) and /g, '$1, ');
}
/* 만들어진 문제 하나를 통째로 옮긴다. 답과 보기는 같은 규칙을 지나므로 짝이 어긋나지 않는다. */
function koreanQ(q) {
  const chord = /^What kind of chord/.test(q.q || ''), ear = /^Listen\. Is this chord/.test(q.q || ''), red = q.fig?.t === 'checkers';
  const f = s => { if (red && s === 'Black') return '검정'; if (ear) return { major: '장화음', minor: '단화음' }[s] || toKo(s); const m = chord && /^(\S+) (major|minor|diminished|augmented)$/.exec(s); return m ? `${m[1]} ${KO_CHORD[m[2]]}` : toKo(s); };
  for (const k of ['ask', 'q', 'eg', 'hint']) if (q[k]) q[k] = toKo(q[k]);
  if (q.k !== 'tap') { q.a = f(q.a); if (q.o) q.o = q.o.map(f); }
  return q;
}
const KO_LIST = Object.fromEntries(Object.entries(KO_FACTS).map(([k, s]) => [k, s.split('|').map((x, i) => { const [a, b] = x.split('='), [c, d] = FACTS[k][i]; return [a || c, b || d]; })]));
const aloudKo = s => String(s).replace(/×/g, ' 곱하기 ').replace(/÷/g, ' 나누기 ').replace(/(\d|\)|x) − /g, '$1 빼기 ').replace(/−/g, ' 마이너스 ').replace(/ \+ /g, ' 더하기 ').replace(/=/g, '는 ').replace(/\?(?=\/|$)/g, ' 무엇').replace(/²/g, ' 제곱').replace(/³/g, ' 세제곱').replace(/√(\d+)/g, '루트 $1').replace(/(\d+)\/(\d+)/g, '$2분의 $1').replace(/▢/g, ' 네모 ').replace(/♯/g, ' 샤프').replace(/♭/g, ' 플랫');

// CHAPTER 1 명사와 관사 (UNIT 01 명사 / UNIT 02 명사의 복수형)
// 사용자가 업로드한 영문법 교재 8장 사진에서 추출·정리한 통합 학습 데이터
// 영문법 · 영단어·숙어 · 읽기 연습 · 쓰기·시험 4개 탭이 모두 UNIT 01 / UNIT 02 기준으로 통일됩니다.

export const CHAPTER1_U1_NAME = 'UNIT 01. 명사와 관사 (a / an)';
export const CHAPTER1_U2_NAME = 'UNIT 02. 명사의 복수형 (-s / -es / -ves)';

export const CHAPTER1_GRAMMAR_UNITS = [
  {
    id: 101,
    unit: CHAPTER1_U1_NAME,
    topic: '명사의 의미와 관사 a / an 구별하기',
    summary: '명사는 사람·장소·사물·동물의 이름이에요! 단수 명사 앞에 자음 소리면 a, 모음(a, e, i, o, u) 소리면 an을 붙여요.',
    rules: [
      {
        title: '명사의 의미 (사람·장소·사물·동물)',
        rule: '명사는 우리 주위에 있는 모든 것들의 이름을 나타내는 말이에요.',
        example: 'teacher, park, book, cat',
        pronunciation: '(티처, 파크, 북, 캣)',
        korean: '선생님(사람), 공원(장소), 책(사물), 고양이(동물)',
        tip: '사람(teacher, doctor), 장소(school, zoo), 사물(book, chair), 동물(cat, dog)'
      },
      {
        title: 'a + 자음 소리로 시작하는 명사',
        rule: '하나의 단수 명사가 자음 소리로 시작하면 앞에 a를 써요.',
        example: 'a book, a dog, a school, a teacher',
        pronunciation: '(어 북, 어 독, 어 스쿨, 어 티처)',
        korean: '책 한 권, 개 한 마리, 학교 하나, 선생님 한 분',
        tip: 'a/e/i/o/u 모음 소리가 아닌 나머지 소리 앞에는 a를 써요!'
      },
      {
        title: 'an + 모음(a, e, i, o, u) 소리로 시작하는 명사',
        rule: '하나의 단수 명사가 모음(a, e, i, o, u) 소리로 시작하면 앞에 an을 써요.',
        example: 'an apple, an egg, an orange, an elephant',
        pronunciation: '(언 애플, 언 에그, 언 오렌지, 언 엘리펀트)',
        korean: '사과 하나, 달걀 하나, 오렌지 하나, 코끼리 한 마리',
        tip: '입으로 발음했을 때 아·에·이·오·우 모음 소리로 시작하면 an!'
      }
    ],
    questions: [
      {
        id: 10101,
        question: '[Warm Up] 빈칸에 알맞은 단어를 고르세요: girl - teacher - boy - ___',
        options: ['zoo', 'doctor', 'sofa', 'bear'],
        answer: 'doctor',
        explanation: 'girl, teacher, boy는 모두 사람이므로 의사(doctor)가 알맞아요.'
      },
      {
        id: 10102,
        question: '[Warm Up] 빈칸에 알맞은 단어를 고르세요: school - museum - restaurant - ___',
        options: ['zoo', 'doctor', 'sofa', 'bear'],
        answer: 'zoo',
        explanation: 'school, museum, restaurant는 모두 장소이므로 동물원(zoo)이 알맞아요.'
      },
      {
        id: 10103,
        question: '[Warm Up] 빈칸에 알맞은 단어를 고르세요: tiger - monkey - elephant - ___',
        options: ['zoo', 'doctor', 'sofa', 'bear'],
        answer: 'bear',
        explanation: 'tiger, monkey, elephant는 모두 동물이므로 곰(bear)이 알맞아요.'
      },
      {
        id: 10104,
        question: '[Warm Up] 빈칸에 알맞은 단어를 고르세요: bag - book - car - ___',
        options: ['zoo', 'doctor', 'sofa', 'bear'],
        answer: 'sofa',
        explanation: 'bag, book, car는 모두 사물이므로 소파(sofa)가 알맞아요.'
      },
      {
        id: 10105,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ eraser (지우개)',
        options: ['a', 'an'],
        answer: 'an',
        explanation: 'eraser는 모음 e 소리로 시작하므로 an을 써요.'
      },
      {
        id: 10106,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ egg (달걀)',
        options: ['a', 'an'],
        answer: 'an',
        explanation: 'egg는 모음 e 소리로 시작하므로 an을 써요.'
      },
      {
        id: 10107,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ elephant (코끼리)',
        options: ['a', 'an'],
        answer: 'an',
        explanation: 'elephant는 모음 e 소리로 시작하므로 an을 써요.'
      },
      {
        id: 10108,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ airplane (비행기)',
        options: ['a', 'an'],
        answer: 'an',
        explanation: 'airplane은 모음 a 소리로 시작하므로 an을 써요.'
      },
      {
        id: 10109,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ igloo (이글루)',
        options: ['a', 'an'],
        answer: 'an',
        explanation: 'igloo는 모음 i 소리로 시작하므로 an을 써요.'
      },
      {
        id: 10110,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ uncle (삼촌)',
        options: ['a', 'an'],
        answer: 'an',
        explanation: 'uncle은 모음 u(어) 소리로 시작하므로 an을 써요.'
      },
      {
        id: 10111,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ artist (예술가)',
        options: ['a', 'an'],
        answer: 'an',
        explanation: 'artist는 모음 a 소리로 시작하므로 an을 써요.'
      },
      {
        id: 10112,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ onion (양파)',
        options: ['a', 'an'],
        answer: 'an',
        explanation: 'onion은 모음 o 소리로 시작하므로 an을 써요.'
      },
      {
        id: 10113,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ house (집)',
        options: ['a', 'an'],
        answer: 'a',
        explanation: 'house는 자음 h(ㅎ) 소리로 시작하므로 a를 써요.'
      },
      {
        id: 10114,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ album (앨범)',
        options: ['a', 'an'],
        answer: 'an',
        explanation: 'album은 모음 a 소리로 시작하므로 an을 써요.'
      },
      {
        id: 10115,
        question: '[Step Up] 알맞은 관사를 고르세요: ___ bottle (병)',
        options: ['a', 'an'],
        answer: 'a',
        explanation: 'bottle은 자음 b 소리로 시작하므로 a를 써요.'
      }
    ],
    answerNotes: 'Warm Up: 1. doctor / 2. zoo / 3. bear / 4. sofa\nStep Up 관사 핵심: a, e, i, o, u 모음 소리로 시작하면 an, 나머지는 a!\n예) an eraser, an egg, an elephant, an airplane, an igloo, an uncle, an artist, an onion, an album\n예) a book, a school, a house, a bottle, a piano, a friend',
    createdAt: '2026-12-31'
  },
  {
    id: 102,
    unit: CHAPTER1_U2_NAME,
    topic: '2개 이상을 나타내는 복수형 만들기',
    summary: '명사 뒤에 s나 es를 붙여 여러 개를 나타내요. s/es가 붙은 복수 명사 앞에는 a나 an을 쓸 수 없어요!',
    rules: [
      {
        title: '대부분의 명사: + s',
        rule: '일반적인 명사 뒤에는 s만 붙여 복수형을 만들어요.',
        example: 'dog → dogs, cat → cats, book → books, girl → girls, tiger → tigers',
        pronunciation: '(독스, 캣츠, 북스, 걸즈, 타이거즈)',
        korean: '개들, 고양이들, 책들, 소녀들, 호랑이들',
        tip: '복수 명사 앞에는 a / an을 쓰지 않아요! (a dogs ❌)'
      },
      {
        title: 's, ch, sh, x로 끝나는 명사: + es',
        rule: '끝이 s, ch, sh, x로 끝나면 es를 붙여 복수형을 만들어요.',
        example: 'bus → buses, box → boxes, watch → watches, dish → dishes, brush → brushes',
        pronunciation: '(버시즈, 박시즈, 와치즈, 디시즈, 브러시즈)',
        korean: '버스들, 상자들, 손목시계들, 접시들, 붓들',
        tip: 'bench → benches, church → churches도 es를 붙여요!'
      },
      {
        title: 'f나 fe로 끝나는 명사: f/fe → ves',
        rule: '단어가 f나 fe로 끝나면 f/fe를 v로 바꾸고 es를 붙여요.',
        example: 'wolf → wolves, leaf → leaves, thief → thieves',
        pronunciation: '(울브즈, 리브즈, 시브즈)',
        korean: '늑대들, 나뭇잎들, 도둑들',
        tip: 'f나 fe를 빼고 + ves로 바뀐다는 걸 기억하세요!'
      }
    ],
    questions: [
      {
        id: 10201,
        question: 'bus의 복수형을 고르세요.',
        options: ['buss', 'buses', 'busves'],
        answer: 'buses',
        explanation: 's로 끝나는 명사는 es를 붙여 buses가 돼요.'
      },
      {
        id: 10202,
        question: 'watch(손목시계)의 복수형을 고르세요.',
        options: ['watchs', 'watches', 'watchves'],
        answer: 'watches',
        explanation: 'ch로 끝나는 명사는 es를 붙여 watches가 돼요.'
      },
      {
        id: 10203,
        question: 'box(상자)의 복수형을 고르세요.',
        options: ['boxs', 'boxes', 'boxves'],
        answer: 'boxes',
        explanation: 'x로 끝나는 명사는 es를 붙여 boxes가 돼요.'
      },
      {
        id: 10204,
        question: 'dish(접시)의 복수형을 고르세요.',
        options: ['dishs', 'dishes', 'dishves'],
        answer: 'dishes',
        explanation: 'sh로 끝나는 명사는 es를 붙여 dishes가 돼요.'
      },
      {
        id: 10205,
        question: 'leaf(나뭇잎)의 복수형을 직접 써 보세요.',
        options: [],
        answer: 'leaves',
        explanation: 'f로 끝나는 명사는 f를 v로 바꾸고 es를 붙여 leaves가 돼요.'
      },
      {
        id: 10206,
        question: 'wolf(늑대)의 복수형을 직접 써 보세요.',
        options: [],
        answer: 'wolves',
        explanation: 'f로 끝나는 명사는 f를 v로 바꾸고 es를 붙여 wolves가 돼요.'
      },
      {
        id: 10207,
        question: 'thief(도둑)의 복수형을 직접 써 보세요.',
        options: [],
        answer: 'thieves',
        explanation: 'f로 끝나는 명사는 f를 v로 바꾸고 es를 붙여 thieves가 돼요.'
      },
      {
        id: 10208,
        question: '다음 중 틀린 표현을 고르세요.',
        options: ['a watch', 'watches', 'a watches'],
        answer: 'a watches',
        explanation: 's나 es가 붙은 복수 명사 앞에는 a나 an을 쓸 수 없어요!'
      }
    ],
    answerNotes: '1. buses / 2. watches / 3. boxes / 4. dishes / 5. leaves / 6. wolves / 7. thieves / 8. a watches\n※ 복수 명사 앞에는 a나 an을 절대 붙이지 않아요!',
    createdAt: '2026-12-31'
  }
];

export const CHAPTER1_VOCAB_WORDS = [
  // UNIT 01. 명사와 관사 (a / an) - 18개
  { id: 9101, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'zoo', meaning: '동물원', engMeaning: 'a place with many animals', isIdiom: false, sentence: 'We go to the zoo.', pronunciation: '(위 고 투 더 주.)', korean: '우리는 동물원에 가요.', idiomTip: '장소 명사' },
  { id: 9102, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'museum', meaning: '박물관', engMeaning: 'a place to see old or special things', isIdiom: false, sentence: 'The museum is very big.', pronunciation: '(더 뮤지엄 이즈 베리 빅.)', korean: '그 박물관은 아주 커요.', idiomTip: '장소 명사' },
  { id: 9103, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'restaurant', meaning: '식당', engMeaning: 'a place where you eat food', isIdiom: false, sentence: 'We eat dinner at a restaurant.', pronunciation: '(위 잇 디너 앳 어 레스토랑.)', korean: '우리는 식당에서 저녁을 먹어요.', idiomTip: '장소 명사' },
  { id: 9104, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'hospital', meaning: '병원', engMeaning: 'a place where doctors help sick people', isIdiom: false, sentence: 'The doctor works at a hospital.', pronunciation: '(더 닥터 웍스 앳 어 하스피털.)', korean: '의사 선생님은 병원에서 일해요.', idiomTip: '장소 명사' },
  { id: 9105, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'library', meaning: '도서관', engMeaning: 'a quiet place with many books', isIdiom: false, sentence: 'I read books at the library.', pronunciation: '(아이 리드 북스 앳 더 라이브러리.)', korean: '나는 도서관에서 책을 읽어요.', idiomTip: '장소 명사' },
  { id: 9106, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'zebra', meaning: '얼룩말', engMeaning: 'an animal with black and white stripes', isIdiom: false, sentence: 'Look at the zebra!', pronunciation: '(룩 앳 더 지브라!)', korean: '저 얼룩말을 봐!', idiomTip: '동물 명사' },
  { id: 9107, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'elephant', meaning: '코끼리', engMeaning: 'a very big gray animal', isIdiom: false, sentence: 'I see an elephant.', pronunciation: '(아이 씨 언 엘리펀트.)', korean: '코끼리 한 마리가 보여요.', idiomTip: '모음 소리 → an elephant' },
  { id: 9108, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'penguin', meaning: '펭귄', engMeaning: 'a black and white bird that swims', isIdiom: false, sentence: 'The penguin is cute.', pronunciation: '(더 펭귄 이즈 큐트.)', korean: '그 펭귄은 귀여워요.', idiomTip: '동물 명사' },
  { id: 9109, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'painter', meaning: '화가', engMeaning: 'a person who paints pictures', isIdiom: false, sentence: 'My aunt is a painter.', pronunciation: '(마이 앤트 이즈 어 페인터.)', korean: '우리 이모는 화가예요.', idiomTip: '사람 명사' },
  { id: 9110, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'artist', meaning: '예술가', engMeaning: 'a person who makes art', isIdiom: false, sentence: 'He is an artist.', pronunciation: '(히 이즈 언 아티스트.)', korean: '그는 예술가예요.', idiomTip: '모음 소리 → an artist' },
  { id: 9111, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'eraser', meaning: '지우개', engMeaning: 'something you use to remove pencil marks', isIdiom: false, sentence: 'I have an eraser.', pronunciation: '(아이 해브 언 이레이저.)', korean: '나는 지우개가 하나 있어요.', idiomTip: '모음 소리 → an eraser' },
  { id: 9112, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'egg', meaning: '달걀', engMeaning: 'food from a hen', isIdiom: false, sentence: 'I eat an egg every morning.', pronunciation: '(아이 잇 언 에그 에브리 모닝.)', korean: '나는 매일 아침 달걀을 먹어요.', idiomTip: '모음 소리 → an egg' },
  { id: 9113, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'airplane', meaning: '비행기', engMeaning: 'a machine that flies in the sky', isIdiom: false, sentence: 'An airplane flies high.', pronunciation: '(언 에어플레인 플라이즈 하이.)', korean: '비행기가 높이 날아요.', idiomTip: '모음 소리 → an airplane' },
  { id: 9114, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'igloo', meaning: '이글루', engMeaning: 'a house made of snow blocks', isIdiom: false, sentence: 'This is an igloo.', pronunciation: '(디스 이즈 언 이글루.)', korean: '이것은 이글루예요.', idiomTip: '모음 소리 → an igloo' },
  { id: 9115, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'island', meaning: '섬', engMeaning: 'land with water all around it', isIdiom: false, sentence: 'It is a small island.', pronunciation: '(잇 이즈 어 스몰 아일랜드.)', korean: '그것은 작은 섬이에요.', idiomTip: '모음 소리 → an island' },
  { id: 9116, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'onion', meaning: '양파', engMeaning: 'a round vegetable', isIdiom: false, sentence: 'Mom cuts an onion.', pronunciation: '(맘 컷츠 언 어니언.)', korean: '엄마가 양파를 자르세요.', idiomTip: '모음 소리 → an onion' },
  { id: 9117, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'uncle', meaning: '삼촌', engMeaning: 'your mom or dad’s brother', isIdiom: false, sentence: 'I visit my uncle.', pronunciation: '(아이 비짓 마이 엉클.)', korean: '나는 삼촌 댁에 놀러 가요.', idiomTip: '모음 소리 → an uncle' },
  { id: 9118, unit: CHAPTER1_U1_NAME, testDate: 'UNIT 01', word: 'garden', meaning: '정원', engMeaning: 'a place where flowers grow', isIdiom: false, sentence: 'Flowers grow in the garden.', pronunciation: '(플라워즈 그로우 인 더 가든.)', korean: '정원에 꽃들이 자라요.', idiomTip: '장소 명사' },

  // UNIT 02. 명사의 복수형 (-s / -es / -ves) - 12개
  { id: 9119, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'watch', meaning: '손목시계', engMeaning: 'a small clock on your wrist', isIdiom: false, sentence: 'I have two watches.', pronunciation: '(아이 해브 투 와치즈.)', korean: '나는 손목시계가 두 개 있어요.', idiomTip: 'ch로 끝남 → watches' },
  { id: 9120, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'church', meaning: '교회', engMeaning: 'a building where people pray', isIdiom: false, sentence: 'There are two churches.', pronunciation: '(데어 얼 투 처치즈.)', korean: '교회가 두 곳 있어요.', idiomTip: 'ch로 끝남 → churches' },
  { id: 9121, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'dish', meaning: '접시', engMeaning: 'a plate for food', isIdiom: false, sentence: 'Wash the dishes, please.', pronunciation: '(워시 더 디시즈, 플리즈.)', korean: '접시들을 씻어 주세요.', idiomTip: 'sh로 끝남 → dishes' },
  { id: 9122, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'brush', meaning: '붓 / 브러시', engMeaning: 'a tool for painting or brushing', isIdiom: false, sentence: 'I clean the brushes.', pronunciation: '(아이 클린 더 브러시즈.)', korean: '나는 붓들을 깨끗이 씻어요.', idiomTip: 'sh로 끝남 → brushes' },
  { id: 9123, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'box', meaning: '상자', engMeaning: 'a container with flat sides', isIdiom: false, sentence: 'Open the boxes, please.', pronunciation: '(오픈 더 박시즈, 플리즈.)', korean: '상자들을 열어 주세요.', idiomTip: 'x로 끝남 → boxes' },
  { id: 9124, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'bus', meaning: '버스', engMeaning: 'a big vehicle for many people', isIdiom: false, sentence: 'Many buses stop here.', pronunciation: '(매니 버시즈 스톱 히어.)', korean: '많은 버스들이 여기에 서요.', idiomTip: 's로 끝남 → buses' },
  { id: 9125, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'bench', meaning: '벤치', engMeaning: 'a long seat in a park', isIdiom: false, sentence: 'Sit on the benches.', pronunciation: '(싯 온 더 벤치즈.)', korean: '벤치들에 앉으세요.', idiomTip: 'ch로 끝남 → benches' },
  { id: 9126, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'leaf', meaning: '나뭇잎', engMeaning: 'a green part of a tree', isIdiom: false, sentence: 'Yellow leaves fall down.', pronunciation: '(옐로우 리브즈 폴 다운.)', korean: '노란 나뭇잎들이 떨어져요.', idiomTip: 'f로 끝남 → leaves' },
  { id: 9127, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'wolf', meaning: '늑대', engMeaning: 'a wild animal like a dog', isIdiom: false, sentence: 'The wolves run fast.', pronunciation: '(더 울브즈 런 패스트.)', korean: '늑대들이 빠르게 달려요.', idiomTip: 'f로 끝남 → wolves' },
  { id: 9128, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'thief', meaning: '도둑', engMeaning: 'a person who steals things', isIdiom: false, sentence: 'The police caught the thieves.', pronunciation: '(더 폴리스 콧 더 시브즈.)', korean: '경찰이 도둑들을 잡았어요.', idiomTip: 'f로 끝남 → thieves' },
  { id: 9129, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'tiger', meaning: '호랑이', engMeaning: 'a big wild cat with stripes', isIdiom: false, sentence: 'Tigers are very strong.', pronunciation: '(타이거즈 얼 베리 스트롱.)', korean: '호랑이들은 아주 힘세어요.', idiomTip: '일반 명사 → tigers' },
  { id: 9130, unit: CHAPTER1_U2_NAME, testDate: 'UNIT 02', word: 'picture', meaning: '그림 / 사진', engMeaning: 'a drawing or photo', isIdiom: false, sentence: 'Look at these pictures.', pronunciation: '(룩 앳 디즈 픽처즈.)', korean: '이 그림들을 보세요.', idiomTip: '일반 명사 → pictures' }
];

export const CHAPTER1_READING_SENTENCES = [
  // Page 1: UNIT 01. 명사와 관사 (a / an) 읽기 예문
  { id: 9201, page: 1, unitName: CHAPTER1_U1_NAME, english: 'This is a book.', pronunciation: '(디스 이즈 어 북.)', korean: '이것은 책 한 권이에요.' },
  { id: 9202, page: 1, unitName: CHAPTER1_U1_NAME, english: 'I have an eraser.', pronunciation: '(아이 해브 언 이레이저.)', korean: '나는 지우개가 하나 있어요.' },
  { id: 9203, page: 1, unitName: CHAPTER1_U1_NAME, english: 'I see an elephant at the zoo.', pronunciation: '(아이 씨 언 엘리펀트 앳 더 주.)', korean: '나는 동물원에서 코끼리 한 마리를 봐요.' },
  { id: 9204, page: 1, unitName: CHAPTER1_U1_NAME, english: 'An airplane flies high.', pronunciation: '(언 에어플레인 플라이즈 하이.)', korean: '비행기가 높이 날아요.' },
  { id: 9205, page: 1, unitName: CHAPTER1_U1_NAME, english: 'I eat an egg every morning.', pronunciation: '(아이 잇 언 에그 에브리 모닝.)', korean: '나는 매일 아침 달걀을 먹어요.' },
  { id: 9206, page: 1, unitName: CHAPTER1_U1_NAME, english: 'He is an artist.', pronunciation: '(히 이즈 언 아티스트.)', korean: '그는 예술가예요.' },
  { id: 9207, page: 1, unitName: CHAPTER1_U1_NAME, english: 'Mom cuts an onion.', pronunciation: '(맘 컷츠 언 어니언.)', korean: '엄마가 양파를 자르세요.' },
  { id: 9208, page: 1, unitName: CHAPTER1_U1_NAME, english: 'I visit my uncle.', pronunciation: '(아이 비짓 마이 엉클.)', korean: '나는 삼촌 댁에 놀러 가요.' },
  // Page 2: UNIT 02. 명사의 복수형 (-s / -es / -ves) 읽기 예문
  { id: 9209, page: 2, unitName: CHAPTER1_U2_NAME, english: 'I have two watches.', pronunciation: '(아이 해브 투 와치즈.)', korean: '나는 손목시계가 두 개 있어요.' },
  { id: 9210, page: 2, unitName: CHAPTER1_U2_NAME, english: 'Wash the dishes, please.', pronunciation: '(워시 더 디시즈, 플리즈.)', korean: '접시들을 씻어 주세요.' },
  { id: 9211, page: 2, unitName: CHAPTER1_U2_NAME, english: 'There are two churches.', pronunciation: '(데어 얼 투 처치즈.)', korean: '교회가 두 곳 있어요.' },
  { id: 9212, page: 2, unitName: CHAPTER1_U2_NAME, english: 'Yellow leaves fall down.', pronunciation: '(옐로우 리브즈 폴 다운.)', korean: '노란 나뭇잎들이 떨어져요.' },
  { id: 9213, page: 2, unitName: CHAPTER1_U2_NAME, english: 'The wolves run fast.', pronunciation: '(더 울브즈 런 패스트.)', korean: '늑대들이 빠르게 달려요.' },
  { id: 9214, page: 2, unitName: CHAPTER1_U2_NAME, english: 'The police caught the thieves.', pronunciation: '(더 폴리스 콧 더 시브즈.)', korean: '경찰이 도둑들을 잡았어요.' }
];

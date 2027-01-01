/* global __firebase_config, __app_id, __initial_auth_token, __APP_VERSION__, __BUILD_NUMBER__ */
import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  ChevronLeft,
  ChevronRight,
  List,
  Settings,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  BookOpen,
  Loader,
  RefreshCw,
  Layers,
  Camera,
  UploadCloud,
  GripHorizontal,
  Sparkles,
  Printer,
  Download,
  CheckCircle2,
  Circle,
  Award,
  Calendar,
  RotateCcw,
  Eye,
  EyeOff,
  FileText,
  ClipboardCheck,
  Scissors,
  ArrowRight,
  Shuffle,
  Check,
  AlertTriangle,
  Lock,
  Unlock,
  KeyRound,
  ShieldCheck,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Mic,
  MicOff
} from 'lucide-react';
import {
  runLocalOcr,
  parseReadingSentencesFromText,
  parseVocabItemsFromText,
  parseGrammarFromText
} from './ocr.js';
import {
  getSavedGeminiApiKey,
  saveGeminiApiKey,
  testGeminiApiKey,
  analyzeReadingWithGemini,
  analyzeVocabWithGemini,
  analyzeGrammarWithGemini,
  analyzeUnifiedUnitWithGemini
} from './gemini.js';
import {
  CHAPTER1_U1_NAME,
  CHAPTER1_U2_NAME,
  CHAPTER1_GRAMMAR_UNITS,
  CHAPTER1_VOCAB_WORDS,
  CHAPTER1_READING_SENTENCES
} from './chapter1Data.js';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithCustomToken,
  signInAnonymously,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch
} from 'firebase/firestore';

// --- Firebase 안전 초기화 (환경 변수가 없거나 공유 링크여도 백지 방지) ---
const appId = typeof __app_id !== 'undefined' && __app_id ? String(__app_id) : 'default-app-id';
const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? String(__APP_VERSION__) : '1.0.0';
const BUILD_NUMBER = typeof __BUILD_NUMBER__ !== 'undefined' && __BUILD_NUMBER__ ? String(__BUILD_NUMBER__) : 'dev';

let auth = null;
let db = null;
try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    const firebaseConfig = typeof __firebase_config === 'string'
      ? JSON.parse(__firebase_config)
      : __firebase_config;
    if (firebaseConfig && firebaseConfig.apiKey) {
      const app = initializeApp(firebaseConfig);
      auth = getAuth(app);
      db = getFirestore(app);
    }
  }
} catch (error) {
  console.warn('Firebase 초기화 건너뜀 (기기 저장소 모드로 동작):', error);
  auth = null;
  db = null;
}

// --- 기본 읽기 연습 예제 데이터 ---
const allSentencesData = [
  { page: 1, english: "The monkeys sing and sing.", pronunciation: "(더 멍키즈 싱 앤 싱.)", korean: "원숭이들이 노래하고 또 노래해요." },
  { page: 1, english: "They're very, very loud!", pronunciation: "(데이얼 베리, 베리 라우드!)", korean: "원숭이들은 아주, 아주 시끄러워요!" },
  { page: 1, english: "The sloths are awake now.", pronunciation: "(더 슬로스 얼 어웨이크 나우.)", korean: "나무늘보들이 이제 잠에서 깼어요." },
  { page: 1, english: "They're tired, and they're slow.", pronunciation: "(데이얼 타이어드, 앤 데이얼 슬로우.)", korean: "나무늘보들은 피곤하고, 느릿느릿해요." },
  { page: 1, english: "Please be quiet, monkeys!", pronunciation: "(플리즈 비 콰이어트, 멍키즈!)", korean: "원숭이들아, 제발 조용히 해줘!" },
  { page: 1, english: "The baby sloth is asleep!", pronunciation: "(더 베이비 슬로스 이즈 어슬립!)", korean: "아기 나무늘보가 자고 있단 말이야!" },
  { page: 1, english: "Oh, dear! Sorry, sloths!", pronunciation: "(오, 디얼! 쏘리, 슬로스!)", korean: "오, 이런! 미안해, 나무늘보들아!" },
  { page: 2, english: "The monkey family isn't boring.", pronunciation: "(더 멍키 패밀리 이즌트 보링.)", korean: "원숭이 가족은 지루하지 않아요." },
  { page: 2, english: "The monkeys are fun.", pronunciation: "(더 멍키즈 얼 펀.)", korean: "원숭이들은 재미있어요." },
  { page: 2, english: "They play...and play...and play all day.", pronunciation: "(데이 플레이...앤 플레이...앤 플레이 올 데이.)", korean: "원숭이들은 하루 종일 놀고... 놀고... 또 놀아요." },
  { page: 2, english: "Are the sloths lazy?", pronunciation: "(얼 더 슬로스 레이지?)", korean: "나무늘보들은 게으를까요?" },
  { page: 2, english: "No, they aren't.", pronunciation: "(노, 데이 아른트.)", korean: "아니요, 그렇지 않아요." },
  { page: 2, english: "The sloths are slow...but they're fun, too!", pronunciation: "(더 슬로스 얼 슬로우...벗 데이얼 펀, 투!)", korean: "나무늘보들은 느려요... 하지만 역시 재미있어요!" },
  { page: 2, english: "The tree is a home for the monkeys and the sloths.", pronunciation: "(더 트리 이즈 어 홈 폴 더 멍키즈 앤 더 슬로스.)", korean: "그 나무는 원숭이들과 나무늘보들의 집이에요." },
  { page: 2, english: "They're different, but they're very happy in the same tree.", pronunciation: "(데이얼 디퍼런트, 벗 데이얼 베리 해피 인 더 세임 트리.)", korean: "그들은 다르지만, 같은 나무에서 아주 행복하답니다." }
];

// --- TRAVEL BLAZER 1A unit1-1 (60개 단어·숙어·초등 예문 데이터) ---
const DEFAULT_VOCAB_UNIT = 'TRAVEL BLAZER 1A unit1-1';

const dailyVocabData = [
  // 4/6 MON
  { id: 1, testDate: '4/6', word: 'bookcase', meaning: '책장', engMeaning: 'a shelf for books', isIdiom: false, sentence: 'Put the book on the bookcase.', pronunciation: '(풋 더 북 온 더 북케이스.)', korean: '그 책을 책장 위에 놓으세요.', idiomTip: 'put A on B : A를 B 위에 놓다' },
  { id: 2, testDate: '4/6', word: 'chair', meaning: '의자', engMeaning: 'something you sit on', isIdiom: false, sentence: 'Sit on the chair, please.', pronunciation: '(싯 온 더 체얼, 플리즈.)', korean: '의자에 앉아 주세요.', idiomTip: 'sit on ~ : ~ 위에 앉다' },
  { id: 3, testDate: '4/6', word: 'computer', meaning: '컴퓨터', engMeaning: 'a machine you use to work or play', isIdiom: false, sentence: 'I use a computer at home.', pronunciation: '(아이 유즈 어 컴퓨터 앳 홈.)', korean: '나는 집에서 컴퓨터를 사용해요.', idiomTip: 'at home : 집에서' },
  { id: 4, testDate: '4/6', word: 'classroom', meaning: '교실', engMeaning: 'a room where students learn', isIdiom: false, sentence: 'Our classroom is very clean.', pronunciation: '(아워 클래스룸 이즈 베리 클린.)', korean: '우리 교실은 아주 깨끗해요.', idiomTip: 'in the classroom : 교실 안에서' },
  { id: 5, testDate: '4/6', word: 'board', meaning: '칠판', engMeaning: 'a place teachers write on', isIdiom: false, sentence: 'Look at the board.', pronunciation: '(룩 앳 더 보드.)', korean: '칠판을 보세요.', idiomTip: 'look at ~ : ~을 보다' },
  { id: 6, testDate: '4/6', word: 'desk', meaning: '책상', engMeaning: 'a table for studying', isIdiom: false, sentence: 'My bag is under the desk.', pronunciation: '(마이 백 이즈 언더 더 데스크.)', korean: '내 가방은 책상 아래에 있어요.', idiomTip: 'under the desk : 책상 아래에' },

  // 4/8 WED
  { id: 7, testDate: '4/8', word: 'door', meaning: '문', engMeaning: 'something you open to go in or out', isIdiom: false, sentence: 'Please close the door.', pronunciation: '(플리즈 클로즈 더 도어.)', korean: '문을 닫아 주세요.', idiomTip: 'open / close the door : 문을 열다 / 닫다' },
  { id: 8, testDate: '4/8', word: 'mouse', meaning: '마우스', engMeaning: 'a small tool to use a computer', isIdiom: false, sentence: 'Click with the mouse.', pronunciation: '(클릭 위드 더 마우스.)', korean: '마우스로 클릭하세요.', idiomTip: 'with ~ : ~을 사용하여' },
  { id: 9, testDate: '4/8', word: 'wall', meaning: '벽', engMeaning: 'the side of a room', isIdiom: false, sentence: 'There is a clock on the wall.', pronunciation: '(데어 이즈 어 클락 온 더 월.)', korean: '벽에 시계가 있어요.', idiomTip: 'on the wall : 벽에 (붙어 있는)' },
  { id: 10, testDate: '4/8', word: 'window', meaning: '창문', engMeaning: 'glass you look through', isIdiom: false, sentence: 'Open the window, please.', pronunciation: '(오픈 더 윈도우, 플리즈.)', korean: '창문을 열어 주세요.', idiomTip: 'look out the window : 창밖을 보다' },
  { id: 11, testDate: '4/8', word: 'teacher', meaning: '선생님', engMeaning: 'a person who teaches', isIdiom: false, sentence: 'My teacher is very kind.', pronunciation: '(마이 티처 이즈 베리 카인드.)', korean: '우리 선생님은 아주 친절하세요.', idiomTip: '' },
  { id: 12, testDate: '4/8', word: 'children', meaning: '아이들', engMeaning: 'kids', isIdiom: false, sentence: 'The children are happy.', pronunciation: '(더 칠드런 얼 해피.)', korean: '아이들이 행복해요.', idiomTip: 'child(아이 1명) → children(아이들)' },

  // 4/10 FRI
  { id: 13, testDate: '4/10', word: 'wait', meaning: '기다리다', engMeaning: 'to stay until something happens', isIdiom: false, sentence: 'Please wait for me.', pronunciation: '(플리즈 웨이트 포 미.)', korean: '나를 기다려 주세요.', idiomTip: 'wait for ~ : ~을 기다리다' },
  { id: 14, testDate: '4/10', word: 'write', meaning: '쓰다', engMeaning: 'to make words with a pen or pencil', isIdiom: false, sentence: 'Write your name here.', pronunciation: '(라이트 유어 네임 히어.)', korean: '여기에 이름을 쓰세요.', idiomTip: 'write down : 적어 두다' },
  { id: 15, testDate: '4/10', word: 'picture', meaning: '그림', engMeaning: 'a drawing or photo', isIdiom: false, sentence: 'Let us take a picture.', pronunciation: '(렛 어스 테이크 어 픽처.)', korean: '사진을 찍자.', idiomTip: 'take a picture : 사진을 찍다 / draw a picture : 그림을 그리다' },
  { id: 16, testDate: '4/10', word: 'favorite', meaning: '가장 좋아하는', engMeaning: 'what you like the most', isIdiom: false, sentence: 'Blue is my favorite color.', pronunciation: '(블루 이즈 마이 페이버릿 컬러.)', korean: '파란색은 내가 가장 좋아하는 색이에요.', idiomTip: 'my favorite ~ : 내가 가장 좋아하는 ~' },
  { id: 17, testDate: '4/10', word: 'student', meaning: '학생', engMeaning: 'a person who learns', isIdiom: false, sentence: 'I am a good student.', pronunciation: '(아이 엠 어 굿 스튜던트.)', korean: '나는 착한 학생이에요.', idiomTip: '' },
  { id: 18, testDate: '4/10', word: 'elementary', meaning: '초등', engMeaning: 'basic; for young students', isIdiom: false, sentence: 'I go to elementary school.', pronunciation: '(아이 고 투 엘리멘터리 스쿨.)', korean: '나는 초등학교에 다녀요.', idiomTip: 'elementary school : 초등학교' },

  // 4/13 MON
  { id: 19, testDate: '4/13', word: 'find', meaning: '찾다', engMeaning: 'to get or see something', isIdiom: false, sentence: 'I cannot find my pencil.', pronunciation: '(아이 캔낫 파인드 마이 펜슬.)', korean: '연필을 못 찾겠어요.', idiomTip: 'find out : 알아내다' },
  { id: 20, testDate: '4/13', word: 'time', meaning: '시간', engMeaning: 'minutes and hours', isIdiom: false, sentence: 'It is time for lunch.', pronunciation: '(잇 이즈 타임 포 런치.)', korean: '점심 먹을 시간이에요.', idiomTip: 'It is time for ~ : ~할 시간이다' },
  { id: 21, testDate: '4/13', word: 'another', meaning: '또 다른', engMeaning: 'one more', isIdiom: false, sentence: 'Can I have another apple?', pronunciation: '(캔 아이 해브 어나더 애플?)', korean: '사과 하나 더 먹어도 될까요?', idiomTip: 'one another : 서로' },
  { id: 22, testDate: '4/13', word: 'read', meaning: '읽다', engMeaning: 'to look at words and understand', isIdiom: false, sentence: 'I read a book every day.', pronunciation: '(아이 리드 어 북 에브리 데이.)', korean: '나는 매일 책을 읽어요.', idiomTip: 'read aloud : 소리 내어 읽다' },
  { id: 23, testDate: '4/13', word: 'playground', meaning: '놀이터', engMeaning: 'a place where children play', isIdiom: false, sentence: 'We play at the playground.', pronunciation: '(위 플레이 앳 더 플레이그라운드.)', korean: '우리는 놀이터에서 놀아요.', idiomTip: 'at the playground : 놀이터에서' },
  { id: 24, testDate: '4/13', word: 'share', meaning: '나누다', engMeaning: 'to give part to others', isIdiom: false, sentence: 'Share your snacks with friends.', pronunciation: '(셰어 유어 스낵스 위드 프렌즈.)', korean: '친구들과 간식을 나눠 먹어요.', idiomTip: 'share A with B : A를 B와 나누다' },

  // 4/15 WED (중복 find 1개는 핵심 숙어 find out으로 확장)
  { id: 25, testDate: '4/15', word: 'slide', meaning: '미끄럼틀', engMeaning: 'to move down on a playground slide', isIdiom: false, sentence: 'I like the yellow slide.', pronunciation: '(아이 라이크 더 옐로우 슬라이드.)', korean: '나는 노란색 미끄럼틀이 좋아요.', idiomTip: 'go down the slide : 미끄럼틀을 타다' },
  { id: 26, testDate: '4/15', word: 'swing', meaning: '그네', engMeaning: 'to move back and forth on a swing', isIdiom: false, sentence: 'Push me on the swing!', pronunciation: '(푸시 미 온 더 스윙!)', korean: '그네 좀 밀어 줘!', idiomTip: 'on the swing : 그네 위에서' },
  { id: 27, testDate: '4/15', word: 'find out', meaning: '알아내다 (찾다)', engMeaning: 'to learn or discover something', isIdiom: true, sentence: 'Let us find out the answer.', pronunciation: '(렛 어스 파인드 아웃 디 앤서.)', korean: '정답을 알아내 보자.', idiomTip: 'find out ~ : (~을) 알아내다, 발견하다' },
  { id: 28, testDate: '4/15', word: 'these', meaning: '이것들', engMeaning: 'things near you (more than one)', isIdiom: false, sentence: 'These are my crayons.', pronunciation: '(디즈 얼 마이 크레욘즈.)', korean: '이것들은 내 크레파스예요.', idiomTip: 'this(1개, 가까움) → these(여러 개, 가까움)' },
  { id: 29, testDate: '4/15', word: 'this', meaning: '이것', engMeaning: 'one thing near you', isIdiom: false, sentence: 'This is my red cap.', pronunciation: '(디스 이즈 마이 레드 캡.)', korean: '이것은 내 빨간 모자예요.', idiomTip: 'This is ~ : 이것은 ~입니다' },
  { id: 30, testDate: '4/15', word: 'those', meaning: '저것들', engMeaning: 'things far from you (more than one)', isIdiom: false, sentence: 'Those are big trees.', pronunciation: '(도즈 얼 빅 트리즈.)', korean: '저것들은 큰 나무들이에요.', idiomTip: 'that(1개, 멂) → those(여러 개, 멂)' },

  // 4/17 FRI
  { id: 31, testDate: '4/17', word: 'that', meaning: '저것', engMeaning: 'one thing far from you', isIdiom: false, sentence: 'That is a tall building.', pronunciation: '(댓 이즈 어 톨 빌딩.)', korean: '저것은 높은 건물이에요.', idiomTip: 'That is ~ : 저것은 ~입니다' },
  { id: 32, testDate: '4/17', word: 'point', meaning: '가리키다', engMeaning: 'to show with your finger', isIdiom: false, sentence: 'Point to the red star.', pronunciation: '(포인트 투 더 레드 스타.)', korean: '빨간 별을 가리키세요.', idiomTip: 'point to / at ~ : ~을 가리키다' },
  { id: 33, testDate: '4/17', word: 'say', meaning: '말하다', engMeaning: 'to speak words', isIdiom: false, sentence: 'Say hello to your friend.', pronunciation: '(세이 헬로 투 유어 프렌드.)', korean: '친구에게 안녕이라고 말하세요.', idiomTip: 'say hello to ~ : ~에게 인사하다' },
  { id: 34, testDate: '4/17', word: 'answer', meaning: '대답하다', engMeaning: 'what you say to a question', isIdiom: false, sentence: 'Please answer my question.', pronunciation: '(플리즈 앤서 마이 퀘스천.)', korean: '내 질문에 대답해 주세요.', idiomTip: 'answer the question : 질문에 대답하다' },
  { id: 35, testDate: '4/17', word: 'ask', meaning: '묻다', engMeaning: 'to say a question', isIdiom: false, sentence: 'You can ask for help.', pronunciation: '(유 캔 애스크 포 헬프.)', korean: '도움을 요청해도 돼요.', idiomTip: 'ask for help : 도움을 요청하다' },
  { id: 36, testDate: '4/17', word: 'sit down', meaning: '앉다', engMeaning: 'to sit on a chair', isIdiom: true, sentence: 'Please sit down right here.', pronunciation: '(플리즈 싯 다운 라이트 히어.)', korean: '바로 여기에 앉아 주세요.', idiomTip: 'sit down ↔ stand up (앉다 ↔ 일어나다)' },

  // 4/20 MON
  { id: 37, testDate: '4/20', word: 'stand up', meaning: '일어나다', engMeaning: 'to get on your feet', isIdiom: true, sentence: 'Everyone, stand up now!', pronunciation: '(에브리원, 스탠드 업 나우!)', korean: '모두들, 지금 일어나세요!', idiomTip: 'stand up ↔ sit down' },
  { id: 38, testDate: '4/20', word: 'open', meaning: '열다', engMeaning: 'to make something not closed', isIdiom: false, sentence: 'Open your book to page ten.', pronunciation: '(오픈 유어 북 투 페이지 텐.)', korean: '책 10쪽을 펴세요.', idiomTip: 'open your book : 책을 펴다' },
  { id: 39, testDate: '4/20', word: 'close', meaning: '닫다', engMeaning: 'to shut something', isIdiom: false, sentence: 'Close your eyes and count.', pronunciation: '(클로즈 유어 아이즈 앤 카운트.)', korean: '눈을 감고 세어 보세요.', idiomTip: 'close your eyes : 눈을 감다' },
  { id: 40, testDate: '4/20', word: 'school', meaning: '학교', engMeaning: 'a place to learn', isIdiom: false, sentence: 'We go to school by bus.', pronunciation: '(위 고 투 스쿨 바이 버스.)', korean: '우리는 버스를 타고 학교에 가요.', idiomTip: 'go to school by bus : 버스로 등교하다' },
  { id: 41, testDate: '4/20', word: 'morning', meaning: '아침', engMeaning: 'the early part of the day', isIdiom: false, sentence: 'I drink milk in the morning.', pronunciation: '(아이 드링크 밀크 인 더 모닝.)', korean: '나는 아침에 우유를 마셔요.', idiomTip: 'in the morning : 아침에' },
  { id: 42, testDate: '4/20', word: 'please', meaning: '제발', engMeaning: 'a polite word when asking', isIdiom: false, sentence: 'Help me, please.', pronunciation: '(헬프 미, 플리즈.)', korean: '제발 도와주세요.', idiomTip: '부탁할 때 문장 앞이나 뒤에 붙여요' },

  // 4/22 WED
  { id: 43, testDate: '4/22', word: 'family', meaning: '가족', engMeaning: 'parents and children', isIdiom: false, sentence: 'I love my family so much.', pronunciation: '(아이 러브 마이 패밀리 소 머치.)', korean: '나는 우리 가족을 정말 사랑해요.', idiomTip: 'so much : 정말 많이' },
  { id: 44, testDate: '4/22', word: 'friend', meaning: '친구', engMeaning: 'someone you like and play with', isIdiom: false, sentence: 'He is my best friend.', pronunciation: '(히 이즈 마이 베스트 프렌드.)', korean: '그는 내 가장 친한 친구예요.', idiomTip: 'best friend : 가장 친한 친구' },
  { id: 45, testDate: '4/22', word: 'people', meaning: '사람들', engMeaning: 'men, women, and children', isIdiom: false, sentence: 'Many people like music.', pronunciation: '(매니 피플 라이크 뮤직.)', korean: '많은 사람들이 음악을 좋아해요.', idiomTip: 'many people : 많은 사람들' },
  { id: 46, testDate: '4/22', word: 'spell', meaning: '철자를 쓰다', engMeaning: 'to say or write letters of a word', isIdiom: false, sentence: 'How do you spell your name?', pronunciation: '(하우 두 유 스펠 유어 네임?)', korean: '이름 철자가 어떻게 되나요?', idiomTip: 'How do you spell ~? : ~ 철자가 뭐예요?' },
  { id: 47, testDate: '4/22', word: 'quiet', meaning: '조용한', engMeaning: 'not loud', isIdiom: false, sentence: 'Be quiet in the library.', pronunciation: '(비 콰이어트 인 더 라이브러리.)', korean: '도서관에서는 조용히 해요.', idiomTip: 'be quiet : 조용히 하다' },
  { id: 48, testDate: '4/22', word: 'slow', meaning: '느린', engMeaning: 'not fast', isIdiom: false, sentence: 'The turtle is very slow.', pronunciation: '(더 터틀 이즈 베리 슬로우.)', korean: '거북이는 아주 느려요.', idiomTip: 'slow ↔ fast (느린 ↔ 빠른)' },

  // 4/24 FRI
  { id: 49, testDate: '4/24', word: 'good at', meaning: '잘하다', engMeaning: 'able to do something well', isIdiom: true, sentence: 'I am good at drawing.', pronunciation: '(아이 엠 굿 앳 드로잉.)', korean: '나는 그림 그리기를 잘해요.', idiomTip: 'be good at + 명사/~ing : ~을 잘하다' },
  { id: 50, testDate: '4/24', word: 'question', meaning: '질문', engMeaning: 'something you ask', isIdiom: false, sentence: 'May I ask a question?', pronunciation: '(메이 아이 애스크 어 퀘스천?)', korean: '질문 하나 해도 될까요?', idiomTip: 'ask a question : 질문하다' },
  { id: 51, testDate: '4/24', word: 'draw', meaning: '그리다', engMeaning: 'to make a picture', isIdiom: false, sentence: 'I draw a cute cat.', pronunciation: '(아이 드로우 어 큐트 캣.)', korean: '나는 귀여운 고양이를 그려요.', idiomTip: 'draw a picture : 그림을 그리다' },
  { id: 52, testDate: '4/24', word: 'well', meaning: '잘', engMeaning: 'in a good way', isIdiom: false, sentence: 'You sing very well!', pronunciation: '(유 싱 베리 웰!)', korean: '너는 노래를 정말 잘해!', idiomTip: 'well : 잘 (동사를 꾸며 줘요)' },
  { id: 53, testDate: '4/24', word: 'try', meaning: '시도하다', engMeaning: 'to do something', isIdiom: false, sentence: 'Let us try one more time.', pronunciation: '(렛 어스 트라이 원 모어 타임.)', korean: '한 번 더 시도해 보자.', idiomTip: 'try your best : 최선을 다하다' },
  { id: 54, testDate: '4/24', word: 'learn', meaning: '배우다', engMeaning: 'to get new knowledge', isIdiom: false, sentence: 'We learn English every day.', pronunciation: '(위 런 잉글리시 에브리 데이.)', korean: '우리는 매일 영어를 배워요.', idiomTip: 'learn from ~ : ~에게서 배우다' },

  // 4/27 MON
  { id: 55, testDate: '4/27', word: 'everyone', meaning: '모두', engMeaning: 'all people', isIdiom: false, sentence: 'Everyone is ready to go.', pronunciation: '(에브리원 이즈 레디 투 고.)', korean: '모두 갈 준비가 됐어요.', idiomTip: 'be ready to ~ : ~할 준비가 되다' },
  { id: 56, testDate: '4/27', word: 'tired', meaning: '피곤한', engMeaning: 'needing rest', isIdiom: false, sentence: 'I feel tired today.', pronunciation: '(아이 필 타이어드 투데이.)', korean: '오늘 피곤해요.', idiomTip: 'feel tired : 피곤함을 느끼다' },
  { id: 57, testDate: '4/27', word: 'stop', meaning: '멈추다', engMeaning: 'to not move or do something', isIdiom: false, sentence: 'Stop running in the hall.', pronunciation: '(스톱 러닝 인 더 홀.)', korean: '복도에서 뛰지 마세요.', idiomTip: 'stop ~ing : ~하는 것을 멈추다' },
  { id: 58, testDate: '4/27', word: 'jump', meaning: '뛰다', engMeaning: 'to go up quickly', isIdiom: false, sentence: 'Jump up and clap!', pronunciation: '(점프 업 앤 클랩!)', korean: '위로 뛰고 박수를 치세요!', idiomTip: 'jump up / jump over : 뛰어오르다 / 뛰어넘다' },
  { id: 59, testDate: '4/27', word: 'feet', meaning: '발들', engMeaning: 'parts of your body you stand on', isIdiom: false, sentence: 'Wash your feet before bed.', pronunciation: '(워시 유어 핏 비포어 베드.)', korean: '자기 전에 발을 씻으세요.', idiomTip: 'foot(발 1개) → feet(발 2개)' },
  { id: 60, testDate: '4/27', word: 'stomp', meaning: '발구르다', engMeaning: 'to step hard and loudly', isIdiom: false, sentence: 'Stomp your feet loudly!', pronunciation: '(스톰프 유어 핏 라우들리!)', korean: '발을 크게 쿵쿵 구르세요!', idiomTip: 'stomp your feet : 발을 구르다' }
];

const DEFAULT_VOCAB_ITEMS = dailyVocabData.map(item => ({
  ...item,
  unit: DEFAULT_VOCAB_UNIT
}));

const HOME_GREETINGS = [
  '안녕! 오늘도 힘내자 ✨',
  '오늘도 한 걸음 더 성장해요! 🚀',
  '영어 실력이 쑥쑥 자라는 중! 🌱',
  '하루 10분이면 충분해요! ⏰',
  '재미있게 읽고 즐겁게 배워요! 🎉',
  '틀려도 괜찮아, 다시 해보자! 💪',
  '오늘의 영어 챌린지 시작! 🏆',
  '자신 있게 소리 내어 읽어봐요! 🎤',
  '꾸준함이 최고의 실력이에요! ⭐',
  '너는 정말 멋지게 잘하고 있어! 💖',
  '새로운 단어가 기다리고 있어요! 📚',
  '오늘도 기분 좋게 출발해 볼까? 🌈',
  '작은 연습이 큰 실력이 돼요! 🌻',
  '오늘 배운 영어, 꼭 기억해 보자! 🧠',
  '영어가 점점 쉬워지고 있어요! 😄',
  '한 문제씩 차근차근 풀어봐요! ✏️',
  '멋진 하루, 영어와 함께 시작! ☀️',
  '노력하는 네가 정말 자랑스러워! 👏',
  '오늘의 목표 달성하러 가볼까? 🎯',
  '천천히 읽어도 아주 잘하는 거야! 🐢',
  '포기하지 않는 마음이 최고예요! 🔥',
  '영어 문장을 말로 해보면 더 쉬워요! 🗣️',
  '오늘도 반짝반짝 빛나는 공부 시간! ✨',
  '조금씩 매일하면 어느새 영어 박사! 🎓',
  '할 수 있어! 지금 바로 시작하자! 🙌'
];

const pickNextGreeting = (current = '') => {
  const candidates = HOME_GREETINGS.filter((g) => g !== current);
  return candidates[Math.floor(Math.random() * candidates.length)] || HOME_GREETINGS[0];
};

const VOCAB_STORAGE_KEY = `kids_english_vocab_v1_${appId}`;
const READING_STORAGE_KEY = `kids_english_reading_v1_${appId}`;
const GRAMMAR_STORAGE_KEY = `kids_english_grammar_v1_${appId}`;
const ANSWER_LOCK_STORAGE_KEY = `kids_english_answer_lock_v1_${appId}`;
const SPEAKING_SCORES_KEY = `kids_english_speaking_scores_v1_${appId}`;

const getSpeakingGrade = (score) => {
  if (score >= 90) return { engPraise: 'Excellent!', stars: 5, label: '완벽해요!', color: 'text-emerald-700', badge: 'bg-emerald-500 text-white' };
  if (score >= 75) return { engPraise: 'Great!', stars: 4, label: '아주 잘했어요!', color: 'text-blue-700', badge: 'bg-blue-500 text-white' };
  if (score >= 60) return { engPraise: 'Good!', stars: 3, label: '잘했어요!', color: 'text-amber-700', badge: 'bg-amber-500 text-white' };
  if (score >= 40) return { engPraise: 'Nice try!', stars: 2, label: '조금만 더 힘내자!', color: 'text-orange-700', badge: 'bg-orange-500 text-white' };
  return { engPraise: 'Try again!', stars: 1, label: '다시 읽어봐요!', color: 'text-rose-700', badge: 'bg-rose-500 text-white' };
};

// --- 기본 영문법 예제 데이터 ---
const DEFAULT_GRAMMAR_UNITS = [
  {
    id: 1,
    unit: 'Unit 1. be동사 (am / is / are)',
    topic: '주어에 맞는 be동사 고르기',
    summary: '주어에 따라 am, is, are를 골라 써요. 뜻은 "~이다", "~에 있다"예요!',
    rules: [
      {
        title: 'I + am (줄임말: I\'m)',
        rule: '나(I)를 말할 때는 항상 am을 써요.',
        example: 'I am a student.',
        pronunciation: '(아이 엠 어 스튜던트.)',
        korean: '나는 학생이에요.',
        tip: "I am은 I'm으로 줄여 쓸 수 있어요."
      },
      {
        title: 'He / She / It / 단수 + is',
        rule: '한 사람이나 하나를 가리킬 때는 is를 써요.',
        example: 'She is very kind.',
        pronunciation: '(쉬 이즈 베리 카인드.)',
        korean: '그녀는 아주 친절해요.',
        tip: "She is → She's, It is → It's"
      },
      {
        title: 'You / We / They / 복수 + are',
        rule: '너(You)나 둘 이상(We, They)일 때는 are를 써요.',
        example: 'They are good friends.',
        pronunciation: '(데이 얼 굿 프렌즈.)',
        korean: '그들은 좋은 친구들이에요.',
        tip: "They are → They're, We are → We're"
      }
    ],
    questions: [
      {
        id: 1,
        question: '빈칸에 알맞은 be동사를 고르세요: I ___ happy today.',
        options: ['am', 'is', 'are'],
        answer: 'am',
        explanation: '주어가 I(나)이므로 be동사 am을 써야 해요.'
      },
      {
        id: 2,
        question: '빈칸에 알맞은 be동사를 고르세요: My teacher ___ in the classroom.',
        options: ['am', 'is', 'are'],
        answer: 'is',
        explanation: 'My teacher는 한 명(3인칭 단수)이므로 is를 써요.'
      },
      {
        id: 3,
        question: '빈칸에 알맞은 be동사를 직접 써 보세요: We ___ ready for school.',
        options: [],
        answer: 'are',
        explanation: '주어가 We(우리, 복수)이므로 are를 써요.'
      }
    ],
    answerNotes: '1번: am  /  2번: is  /  3번: are\n※ 팁: 주어 뒤에 오는 명사가 1개면 is, 여러 개면 are를 먼저 확인해 보세요!',
    createdAt: '2026-12-31'
  }
];

// --- 비밀번호 해시 / 복구 코드 유틸리티 ---
const hashSecret = async (rawValue) => {
  const normalized = String(rawValue ?? '').trim();
  const salted = `kiddo_english_lock_v1::${normalized}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(salted);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch (e) {
    console.warn('SHA-256 fallback 사용:', e);
  }
  let h = 2166136261;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb_${(h >>> 0).toString(16)}`;
};

const generateRecoveryCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
    if (i === 2) out += '-';
  }
  return out;
};

const SECURITY_QUESTION_PRESETS = [
  '아이가 태어난 달은 몇 월인가요?',
  '아이가 가장 좋아하는 동물은 무엇인가요?',
  '아이가 가장 좋아하는 색깔은 무엇인가요?',
  '우리 가족이 자주 가는 여행지는 어디인가요?'
];

const PDF_FONT = '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Pretendard", system-ui, sans-serif';

// --- 날짜/유틸리티 헬퍼 ---
const getTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getShortTodayDate = () => {
  const now = new Date();
  return `${now.getMonth() + 1}/${now.getDate()}`;
};

const escapeRegExp = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const seededShuffle = (arr, seed = 0) => {
  const copy = [...arr];
  if (!seed) return copy;
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const buildWordPattern = (word) => {
  const trimmed = String(word || '').trim();
  if (!trimmed) return null;
  if (trimmed.includes(' ')) {
    const parts = trimmed.split(/\s+/).map(escapeRegExp);
    return new RegExp(`\\b(${parts.join('\\s+')})\\b`, 'i');
  }
  return new RegExp(`\\b(${escapeRegExp(trimmed)}(?:s|es|ed|ing)?)\\b`, 'i');
};

const renderHighlightedSentence = (sentence, word) => {
  const text = String(sentence || '');
  if (!text) return null;
  const regex = buildWordPattern(word);
  if (!regex) return text;
  const parts = text.split(regex);
  if (parts.length <= 1) return text;
  return parts.map((part, i) => {
    if (i % 2 === 1) {
      return (
        <span
          key={i}
          className="bg-yellow-200 text-amber-900 px-1 rounded underline decoration-amber-400 decoration-2 font-extrabold"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
};

const buildBlankSentence = (sentence, word) => {
  const text = String(sentence || '');
  const trimmed = String(word || '').trim();
  if (!text || !trimmed) return text;
  const regex = buildWordPattern(trimmed);
  const blank = trimmed.includes(' ')
    ? trimmed.split(/\s+/).map(() => '______').join(' ')
    : '__________';
  if (regex && regex.test(text)) {
    return text.replace(regex, blank);
  }
  return `${text}  ( ${blank} )`;
};

const buildFirstLetterHint = (target, isSentence = false) => {
  const raw = String(target || '').trim();
  if (!raw) return '';
  const tokens = raw.split(/\s+/);
  return tokens.map((tok) => {
    const match = tok.match(/^([A-Za-z']+)([.,!?;:]*)$/);
    if (!match) return tok;
    const core = match[1];
    const punct = match[2] || '';
    if (core.length <= 1) return `${core}${punct}`;
    const maskLen = Math.max(1, Math.min(core.length - 1, isSentence ? 3 : core.length - 1));
    return `${core[0]}${'_'.repeat(maskLen)}${punct}`;
  }).join(' ');
};

const getScrambledTokens = (sentence, seed = 1, keepCapital = true) => {
  const clean = String(sentence || '').trim();
  if (!clean) return [];
  const rawTokens = clean.split(/\s+/).map((tok) => {
    if (keepCapital) return tok;
    const stripped = tok.replace(/[.,!?]+$/g, '');
    if (/^I(?:'m|'ll|'ve|'d)?$/i.test(stripped)) {
      return stripped.replace(/^i/, 'I');
    }
    return stripped.toLowerCase();
  }).filter(Boolean);

  if (rawTokens.length <= 1) return rawTokens;
  let shuffled = seededShuffle(rawTokens, seed || 17);
  if (shuffled.join(' ') === rawTokens.join(' ')) {
    shuffled = [...rawTokens.slice(1), rawTokens[0]];
  }
  return shuffled;
};

const normalizeAnswer = (str) =>
  String(str || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.,!?;:"“”~()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const checkOnlineAnswer = (q, userAnswer) => {
  const normUser = normalizeAnswer(userAnswer);
  if (!normUser) return false;
  if (q.qType === 'en_to_ko') {
    const rawMeaning = String(q.item.meaning || '');
    const candidates = rawMeaning
      .split(/[\/,()]/)
      .map(s => normalizeAnswer(s))
      .filter(Boolean);
    const fullNorm = normalizeAnswer(rawMeaning);
    return normUser === fullNorm || candidates.includes(normUser);
  }
  if (q.qType === 'mc_meaning') {
    return String(userAnswer) === String(q.item.id);
  }
  if (q.qType === 'scramble' || q.qType === 'full_sentence') {
    return normUser === normalizeAnswer(q.item.sentence);
  }
  return normUser === normalizeAnswer(q.item.word);
};

const getExamTypeLabel = (testType, sentenceStyle = 'scramble') => {
  switch (testType) {
    case 'comprehensive':
      return sentenceStyle === 'full'
        ? '종합 시험지 (단어+빈칸+문장 전체 쓰기)'
        : '종합 시험지 (단어+빈칸+어순 배열)';
    case 'ko_to_en': return '뜻 보고 영어 쓰기';
    case 'en_to_ko': return '영어 보고 뜻 쓰기';
    case 'blank': return '빈칸 예문 채우기';
    case 'scramble': return '어순 배열 문장 쓰기';
    case 'full_sentence': return '문장 전체 쓰기 (도전)';
    case 'mixed': return '혼합 시험';
    case 'mc_meaning': return '객관식 뜻 고르기';
    default: return '영어 단어·숙어 시험';
  }
};

// 시험지 섹션 및 문항 리스트 통합 생성 (미리보기 · PDF · 온라인 시험 동일 구성)
const buildExamSections = (
  items,
  {
    testType = 'comprehensive',
    sentenceStyle = 'scramble',
    sentenceCount = '2',
    seed = 0,
    keepCapital = true,
    distractorPool = dailyVocabData
  } = {}
) => {
  if (!Array.isArray(items) || items.length === 0) return [];
  const safePool = Array.isArray(distractorPool) && distractorPool.length >= 4
    ? distractorPool
    : dailyVocabData;
  const hasSentence = (w) => String(w.sentence || '').trim() !== '';
  let qNo = 1;

  const makeQuestion = (item, qType, sectionKey, idx) => {
    const tokens = qType === 'scramble'
      ? getScrambledTokens(item.sentence, seed ? seed + (Number(item.id) || 1) * 7 + idx : (Number(item.id) || 1) * 13 + idx, keepCapital)
      : [];
    const choices = qType === 'mc_meaning'
      ? seededShuffle(
          [
            item,
            ...seededShuffle(
              safePool.filter(w => w.id !== item.id),
              (seed || 701) + (Number(item.id) || 1) * 11
            ).slice(0, 3)
          ],
          (seed || 919) + (Number(item.id) || 1) * 5
        )
      : [];

    const num = qNo++;
    return {
      qid: `${sectionKey}-${qType}-${item.id}-${idx}`,
      num,
      item,
      qType,
      tokens,
      choices
    };
  };

  if (testType === 'comprehensive') {
    const partAItems = seededShuffle(items, seed);
    const partBItems = seededShuffle(items.filter(hasSentence), seed ? seed + 17 : 0);

    const sentenceItems = items.filter(hasSentence);
    const idiomPool = seededShuffle(sentenceItems.filter(w => w.isIdiom), seed ? seed + 31 : 7);
    const normalPool = seededShuffle(sentenceItems.filter(w => !w.isIdiom), seed ? seed + 53 : 19);
    const combinedPool = [...idiomPool, ...normalPool];
    const partCItems = sentenceCount === 'all'
      ? combinedPool
      : combinedPool.slice(0, Math.min(2, combinedPool.length));
    const partCType = sentenceStyle === 'full' ? 'full_sentence' : 'scramble';

    const sections = [
      {
        id: 'partA',
        title: 'Part A. 핵심 단어 · 숙어 확인',
        desc: '한글 뜻을 보고 영어 단어 또는 숙어를 써 보세요.',
        questions: partAItems.map((item, idx) => makeQuestion(item, 'ko_to_en', 'A', idx))
      }
    ];
    if (partBItems.length > 0) {
      sections.push({
        id: 'partB',
        title: 'Part B. 숙어 · 문장 빈칸 채우기',
        desc: '문맥과 해석을 보고 빈칸에 알맞은 단어나 숙어를 채워 보세요.',
        questions: partBItems.map((item, idx) => makeQuestion(item, 'blank', 'B', idx))
      });
    }
    if (partCItems.length > 0) {
      sections.push({
        id: 'partC',
        title: partCType === 'scramble' ? 'Part C. 문장 완성하기 (어순 배열)' : 'Part C. 문장 완성하기 (도전! 전체 쓰기)',
        desc: partCType === 'scramble'
          ? '보기 단어를 바른 순서로 배열해 문장 전체를 써 보세요.'
          : '한글 뜻을 보고 영어 문장 전체를 직접 써 보세요.',
        questions: partCItems.map((item, idx) => makeQuestion(item, partCType, 'C', idx))
      });
    }
    return sections;
  }

  const needsSentence = testType === 'blank' || testType === 'scramble' || testType === 'full_sentence';
  const eligibleItems = needsSentence ? items.filter(hasSentence) : items;
  const ordered = seededShuffle(eligibleItems, seed);
  const questions = ordered.map((item, idx) => {
    const resolvedType = testType === 'mixed'
      ? (!hasSentence(item)
          ? 'ko_to_en'
          : idx % 3 === 0 ? 'ko_to_en' : idx % 3 === 1 ? 'blank' : (sentenceStyle === 'full' ? 'full_sentence' : 'scramble'))
      : testType;
    return makeQuestion(item, resolvedType, 'S', idx);
  });

  return [
    {
      id: 'single',
      title: '',
      desc: '',
      questions
    }
  ];
};

// --- 순수 JS JPEG→PDF 변환기 (외부 라이브러리 없음) ---
const base64ToUint8Array = (base64) => {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const buildPdfFromCanvases = (canvases) => {
  const enc = new TextEncoder();
  const chunks = [];
  let offset = 0;
  const offsets = {};

  const pushStr = (str) => {
    const bytes = enc.encode(str);
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushBytes = (bytes) => {
    chunks.push(bytes);
    offset += bytes.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageIds = canvases.map((_, idx) => 3 + idx * 3);
  const totalObjs = 2 + canvases.length * 3;

  // 1: Catalog
  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = offset;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${canvases.length} >>\nendobj\n`);

  const PDF_W = 595.28;
  const PDF_H = 841.89;

  canvases.forEach((canvas, idx) => {
    const pageObjId = 3 + idx * 3;
    const imgObjId = 4 + idx * 3;
    const contentObjId = 5 + idx * 3;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const jpegBytes = base64ToUint8Array(dataUrl.split(',')[1]);

    // Page
    offsets[pageObjId] = offset;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_W} ${PDF_H}] /Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    // Image XObject
    offsets[imgObjId] = offset;
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    // Content stream
    const contentStr = `q\n${PDF_W} 0 0 ${PDF_H} 0 0 cm\n/Im0 Do\nQ\n`;
    const contentBytes = enc.encode(contentStr);
    offsets[contentObjId] = offset;
    pushStr(`${contentObjId} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream\nendobj\n');
  });

  const xrefOffset = offset;
  pushStr(`xref\n0 ${totalObjs + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= totalObjs; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  return new Blob(chunks, { type: 'application/pdf' });
};

// --- 캔버스 PDF 드로잉 유틸리티 ---
const createA4Canvas = (w = 1240, h = 1754) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  return { canvas, ctx };
};

const drawRoundedRect = (ctx, x, y, w, h, r, fill, stroke, lineWidth = 2) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
};

const wrapCanvasText = (ctx, text, maxWidth) => {
  const str = String(text || '').trim();
  if (!str) return [];
  const words = str.split(/\s+/);
  const lines = [];
  let current = '';

  const pushLongWord = (w) => {
    let buf = '';
    for (const ch of w) {
      if (ctx.measureText(buf + ch).width > maxWidth && buf) {
        lines.push(buf);
        buf = ch;
      } else {
        buf += ch;
      }
    }
    return buf;
  };

  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(w).width > maxWidth) {
        current = pushLongWord(w);
      } else {
        current = w;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
};

const drawFourLineCanvas = (ctx, x, y, w, h, traceText = '', fontSize = 26) => {
  drawRoundedRect(ctx, x, y, w, h, 8, '#ffffff', '#e2e8f0', 1.5);
  const padY = h * 0.16;
  const lineGap = (h - padY * 2) / 3;
  const ys = [y + padY, y + padY + lineGap, y + padY + lineGap * 2, y + padY + lineGap * 3];

  ctx.save();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 8, ys[0]); ctx.lineTo(x + w - 8, ys[0]);
  ctx.moveTo(x + 8, ys[1]); ctx.lineTo(x + w - 8, ys[1]);
  ctx.moveTo(x + 8, ys[3]); ctx.lineTo(x + w - 8, ys[3]);
  ctx.stroke();

  // 빨간색 기준선 (3번째 줄)
  ctx.strokeStyle = '#f87171';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 8, ys[2]); ctx.lineTo(x + w - 8, ys[2]);
  ctx.stroke();

  if (traceText) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 ${fontSize}px ${PDF_FONT}`;
    ctx.fillText(traceText, x + 14, ys[2] - 2, w - 28);
  }
  ctx.restore();
};

const drawReviewBoxes = (ctx, rightX, y, label = '복습') => {
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.font = `700 13px ${PDF_FONT}`;
  const boxSize = 14;
  const gap = 5;
  let bx = rightX;
  for (let i = 0; i < 3; i++) {
    bx -= boxSize;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, y - 11, boxSize, boxSize);
    bx -= gap;
  }
  ctx.fillText(label, bx - 4, y + 1);
  ctx.restore();
};

// --- A4 쓰기 연습지 PDF 캔버스 생성 ---
const generateWritingWorksheetCanvases = (
  items,
  { subtitle, unitLabel = DEFAULT_VOCAB_UNIT, repeatCount = 4, includeSentence = true, includeTracing = true }
) => {
  const A4_W = 1240;
  const A4_H = 1754;
  const MARGIN = 64;
  const INNER_W = A4_W - MARGIN * 2;
  const canvases = [];
  let ctx = null;
  let y = 0;

  const startNewPage = () => {
    const created = createA4Canvas(A4_W, A4_H);
    canvases.push(created.canvas);
    ctx = created.ctx;

    drawRoundedRect(ctx, MARGIN, 48, INNER_W, 118, 16, '#fffbeb', '#f59e0b', 3);
    ctx.fillStyle = '#78350f';
    ctx.font = `800 32px ${PDF_FONT}`;
    ctx.fillText('영어 단어 · 숙어 쓰기 연습지', MARGIN + 28, 100);
    ctx.fillStyle = '#92400e';
    ctx.font = `600 18px ${PDF_FONT}`;
    ctx.fillText(`${unitLabel}  |  ${subtitle}`, MARGIN + 28, 138, INNER_W - 330);

    ctx.fillStyle = '#334155';
    ctx.font = `700 17px ${PDF_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('날짜: _______________', MARGIN + INNER_W - 28, 96);
    ctx.fillText('이름: _______________', MARGIN + INNER_W - 28, 134);
    ctx.textAlign = 'left';

    y = 192;
  };

  startNewPage();

  items.forEach((item, idx) => {
    const hasSent = Boolean(includeSentence && String(item.sentence || '').trim());
    ctx.font = `600 19px ${PDF_FONT}`;
    const sentLines = hasSent
      ? wrapCanvasText(ctx, `예문: ${item.sentence}   (${item.korean || ''})`, INNER_W - 44)
      : [];
    const wordBoxH = 74;
    const sentBoxH = hasSent ? 22 + sentLines.length * 26 + 10 + 70 : 0;
    const cardH = 56 + wordBoxH + (hasSent ? 16 + sentBoxH : 0) + 18;

    if (y + cardH > A4_H - 72) {
      startNewPage();
    }

    drawRoundedRect(ctx, MARGIN, y, INNER_W, cardH, 12, '#f8fafc', '#cbd5e1', 1.8);

    // 번호 + 단어 + 뜻
    drawRoundedRect(ctx, MARGIN + 16, y + 14, 38, 30, 10, '#f59e0b', null);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 16px ${PDF_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(idx + 1), MARGIN + 35, y + 35);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#0f172a';
    ctx.font = `800 24px ${PDF_FONT}`;
    const titleText = `${item.isIdiom ? '★ ' : ''}${item.word}`;
    ctx.fillText(titleText, MARGIN + 66, y + 37, 360);

    const wordWidth = Math.min(360, ctx.measureText(titleText).width);
    ctx.fillStyle = '#1d4ed8';
    ctx.font = `700 20px ${PDF_FONT}`;
    ctx.fillText(item.meaning || '', MARGIN + 84 + wordWidth, y + 36, 280);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.font = `600 15px ${PDF_FONT}`;
    const metaLabel = [item.testDate ? `${item.testDate} 범위` : '', item.engMeaning || ''].filter(Boolean).join('  |  ');
    ctx.fillText(metaLabel, MARGIN + INNER_W - 18, y + 36, 460);
    ctx.textAlign = 'left';

    // 반복 쓰기 칸
    const cols = Math.max(2, Math.min(5, Number(repeatCount) || 4));
    const colGap = 12;
    const cellW = (INNER_W - 36 - colGap * (cols - 1)) / cols;
    for (let c = 0; c < cols; c++) {
      drawFourLineCanvas(
        ctx,
        MARGIN + 18 + c * (cellW + colGap),
        y + 54,
        cellW,
        wordBoxH,
        includeTracing && c === 0 ? item.word : '',
        item.word.length > 12 ? 20 : 25
      );
    }

    // 예문 쓰기 칸
    if (hasSent) {
      let sy = y + 56 + wordBoxH + 28;
      ctx.fillStyle = '#334155';
      ctx.font = `700 18px ${PDF_FONT}`;
      sentLines.forEach((line) => {
        ctx.fillText(line, MARGIN + 20, sy);
        sy += 26;
      });
      drawFourLineCanvas(
        ctx,
        MARGIN + 18,
        sy - 10,
        INNER_W - 36,
        70,
        includeTracing ? item.sentence : '',
        22
      );
    }

    y += cardH + 18;
  });

  const total = canvases.length;
  canvases.forEach((canvas, idx) => {
    const pctx = canvas.getContext('2d');
    pctx.fillStyle = '#94a3b8';
    pctx.font = `600 15px ${PDF_FONT}`;
    pctx.textAlign = 'center';
    pctx.fillText(`${unitLabel}  ·  ${idx + 1} / ${total} 페이지`, A4_W / 2, A4_H - 34);
    pctx.textAlign = 'left';
  });

  return canvases;
};

// --- A4 시험지 + 정답지 PDF 캔버스 생성 ---
const generateTestSheetCanvases = (
  items,
  {
    subtitle,
    unitLabel = DEFAULT_VOCAB_UNIT,
    testType = 'comprehensive',
    showHint = true,
    includeAnswerKey = true,
    sections = null,
    sentenceStyle = 'scramble',
    sentenceCount = '2',
    seed = 0,
    keepCapital = true,
    distractorPool = dailyVocabData
  }
) => {
  const A4_W = 1240;
  const A4_H = 1754;
  const MARGIN = 60;
  const INNER_W = A4_W - MARGIN * 2;
  const canvases = [];
  const effectiveSections = Array.isArray(sections) && sections.length > 0
    ? sections
    : buildExamSections(items, { testType, sentenceStyle, sentenceCount, seed, keepCapital, distractorPool });
  const typeLabel = getExamTypeLabel(testType, sentenceStyle);
  const totalQ = effectiveSections.reduce((acc, s) => acc + s.questions.length, 0);

  let ctx = null;
  let y = 0;

  const startTestPage = (isFirst = false) => {
    const created = createA4Canvas(A4_W, A4_H);
    canvases.push(created.canvas);
    ctx = created.ctx;

    if (isFirst) {
      drawRoundedRect(ctx, MARGIN, 46, INNER_W, 126, 16, '#eff6ff', '#2563eb', 3);
      ctx.fillStyle = '#1e3a8a';
      ctx.font = `800 32px ${PDF_FONT}`;
      ctx.fillText('영어 단어 · 숙어 확인 시험지', MARGIN + 28, 96);
      ctx.fillStyle = '#1d4ed8';
      ctx.font = `700 17px ${PDF_FONT}`;
      ctx.fillText(`${unitLabel}  |  ${subtitle}`, MARGIN + 28, 129, INNER_W - 330);
      ctx.fillStyle = '#475569';
      ctx.font = `600 15px ${PDF_FONT}`;
      ctx.fillText(`유형: ${typeLabel}  ·  총 ${totalQ}문항`, MARGIN + 28, 155, INNER_W - 330);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1e293b';
      ctx.font = `700 16px ${PDF_FONT}`;
      ctx.fillText('날짜: _____________', MARGIN + INNER_W - 26, 86);
      ctx.fillText('이름: _____________', MARGIN + INNER_W - 26, 118);
      ctx.fillStyle = '#dc2626';
      ctx.fillText(`점수:      / ${totalQ}`, MARGIN + INNER_W - 26, 150);
      ctx.textAlign = 'left';
      y = 198;
    } else {
      ctx.fillStyle = '#1e3a8a';
      ctx.font = `800 20px ${PDF_FONT}`;
      ctx.fillText(`영어 단어 · 숙어 확인 시험지 (계속) — ${subtitle}`, MARGIN, 78);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(MARGIN, 94);
      ctx.lineTo(MARGIN + INNER_W, 94);
      ctx.stroke();
      y = 118;
    }
  };

  startTestPage(true);

  effectiveSections.forEach((sec) => {
    if (sec.questions.length === 0) return;

    if (sec.title) {
      if (y + 165 > A4_H - 72) startTestPage(false);
      drawRoundedRect(ctx, MARGIN, y, INNER_W, 56, 10, '#1e3a8a', null);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 20px ${PDF_FONT}`;
      ctx.fillText(sec.title, MARGIN + 20, y + 30);
      ctx.fillStyle = '#bfdbfe';
      ctx.font = `600 14px ${PDF_FONT}`;
      ctx.fillText(sec.desc || '', MARGIN + 20, y + 48, INNER_W - 40);
      y += 70;
    }

    sec.questions.forEach((q) => {
      const item = q.item;
      let cardH = 92;
      let blankLines = [];
      let tokenLines = [];
      let hintText = '';

      if (q.qType === 'blank') {
        ctx.font = `700 21px ${PDF_FONT}`;
        blankLines = wrapCanvasText(ctx, buildBlankSentence(item.sentence, item.word), INNER_W - 360);
        cardH = Math.max(96, 52 + blankLines.length * 28 + 20);
      } else if (q.qType === 'scramble') {
        ctx.font = `700 19px ${PDF_FONT}`;
        tokenLines = wrapCanvasText(ctx, `보기: [  ${q.tokens.join('  /  ')}  ]`, INNER_W - 110);
        cardH = 66 + tokenLines.length * 28 + 80;
      } else if (q.qType === 'full_sentence') {
        hintText = showHint ? buildFirstLetterHint(item.sentence, true) : '';
        cardH = hintText ? 156 : 132;
      } else {
        cardH = 92;
      }

      if (y + cardH > A4_H - 72) startTestPage(false);

      drawRoundedRect(ctx, MARGIN, y, INNER_W, cardH, 10, '#f8fafc', '#cbd5e1', 1.5);

      // 번호 배지
      drawRoundedRect(ctx, MARGIN + 14, y + 18, 38, 32, 8, '#2563eb', null);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 16px ${PDF_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(q.num), MARGIN + 33, y + 40);
      ctx.textAlign = 'left';

      if (q.qType === 'ko_to_en') {
        ctx.fillStyle = '#0f172a';
        ctx.font = `800 24px ${PDF_FONT}`;
        const label = `${item.isIdiom ? '[숙어] ' : ''}${item.meaning || ''}`;
        ctx.fillText(label, MARGIN + 64, y + (showHint ? 42 : 52), 480);
        if (showHint) {
          ctx.fillStyle = '#64748b';
          ctx.font = `600 15px ${PDF_FONT}`;
          ctx.fillText(`힌트: ${buildFirstLetterHint(item.word, false)}`, MARGIN + 64, y + 70, 480);
        }
        drawFourLineCanvas(ctx, MARGIN + 560, y + 16, INNER_W - 580, 60, '', 22);
      } else if (q.qType === 'en_to_ko') {
        const prompt = item.isIdiom ? `★ ${item.word}` : item.word;
        ctx.fillStyle = '#0f172a';
        ctx.font = `800 25px ${PDF_FONT}`;
        ctx.fillText(prompt, MARGIN + 64, y + (showHint && item.engMeaning ? 40 : 50), 480);
        if (showHint && item.engMeaning) {
          ctx.fillStyle = '#64748b';
          ctx.font = `600 14px ${PDF_FONT}`;
          ctx.fillText(`(${item.engMeaning})`, MARGIN + 64, y + 68, 480);
        }
        drawRoundedRect(ctx, MARGIN + 560, y + 20, INNER_W - 580, 52, 8, '#ffffff', '#94a3b8', 1.5);
        ctx.fillStyle = '#94a3b8';
        ctx.font = `600 14px ${PDF_FONT}`;
        ctx.fillText('한글 뜻을 쓰세요', MARGIN + 576, y + 51);
      } else if (q.qType === 'blank') {
        let by = y + 36;
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 21px ${PDF_FONT}`;
        blankLines.forEach((line) => {
          ctx.fillText(line, MARGIN + 64, by);
          by += 28;
        });
        ctx.fillStyle = '#475569';
        ctx.font = `600 15px ${PDF_FONT}`;
        ctx.fillText(`해석: ${item.korean || ''}${showHint ? `  (${buildFirstLetterHint(item.word, false)})` : ''}`, MARGIN + 64, y + cardH - 18, INNER_W - 360);
        drawFourLineCanvas(ctx, MARGIN + INNER_W - 275, y + (cardH - 58) / 2, 255, 58, '', 20);
      } else if (q.qType === 'scramble') {
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 20px ${PDF_FONT}`;
        ctx.fillText(item.korean || '', MARGIN + 64, y + 40, INNER_W - 90);
        let ty = y + 72;
        ctx.fillStyle = '#6b21a8';
        ctx.font = `700 18px ${PDF_FONT}`;
        tokenLines.forEach((line) => {
          ctx.fillText(line, MARGIN + 64, ty);
          ty += 28;
        });
        drawFourLineCanvas(ctx, MARGIN + 64, y + cardH - 72, INNER_W - 86, 58, '', 20);
      } else if (q.qType === 'full_sentence') {
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 21px ${PDF_FONT}`;
        ctx.fillText(item.korean || '', MARGIN + 64, y + 40, INNER_W - 90);
        if (hintText) {
          ctx.fillStyle = '#64748b';
          ctx.font = `600 16px ${PDF_FONT}`;
          ctx.fillText(`힌트: ${hintText}`, MARGIN + 64, y + 68, INNER_W - 90);
        }
        drawFourLineCanvas(ctx, MARGIN + 64, y + cardH - 74, INNER_W - 86, 60, '', 20);
      }

      y += cardH + 14;
    });

    y += 10;
  });

  // 정답지 별도 페이지
  if (includeAnswerKey) {
    let actx = null;
    let ay = 0;

    const startAnswerPage = (first = false) => {
      const created = createA4Canvas(A4_W, A4_H);
      canvases.push(created.canvas);
      actx = created.ctx;
      drawRoundedRect(actx, MARGIN, 46, INNER_W, 92, 14, '#ecfdf5', '#10b981', 3);
      actx.fillStyle = '#065f46';
      actx.font = `800 28px ${PDF_FONT}`;
      actx.fillText(first ? '정답지 (선생님·부모님 채점용)' : '정답지 (계속)', MARGIN + 26, 92);
      actx.fillStyle = '#047857';
      actx.font = `600 16px ${PDF_FONT}`;
      actx.fillText(`${unitLabel}  |  ${subtitle}  ·  ${typeLabel}`, MARGIN + 26, 121, INNER_W - 52);
      ay = 166;
    };

    startAnswerPage(true);

    effectiveSections.forEach((sec) => {
      if (sec.questions.length === 0) return;
      if (sec.title) {
        if (ay + 80 > A4_H - 72) startAnswerPage(false);
        actx.fillStyle = '#065f46';
        actx.font = `800 19px ${PDF_FONT}`;
        actx.fillText(sec.title, MARGIN + 4, ay + 24);
        actx.strokeStyle = '#a7f3d0';
        actx.lineWidth = 2;
        actx.beginPath();
        actx.moveTo(MARGIN, ay + 34);
        actx.lineTo(MARGIN + INNER_W, ay + 34);
        actx.stroke();
        ay += 48;
      }

      sec.questions.forEach((q) => {
        const answerText = q.qType === 'en_to_ko'
          ? q.item.meaning
          : (q.qType === 'scramble' || q.qType === 'full_sentence')
          ? q.item.sentence
          : q.item.word;
        const tipLine = q.item.idiomTip ? `💡 ${q.item.idiomTip}` : '';
        const rowH = tipLine ? 56 : 36;
        if (ay + rowH > A4_H - 64) startAnswerPage(false);

        actx.fillStyle = '#0f172a';
        actx.font = `800 17px ${PDF_FONT}`;
        actx.fillText(`${q.num}. ${answerText}`, MARGIN + 10, ay + 22, INNER_W - 20);
        if (tipLine) {
          actx.fillStyle = '#6d28d9';
          actx.font = `600 14px ${PDF_FONT}`;
          actx.fillText(tipLine, MARGIN + 34, ay + 44, INNER_W - 44);
        }
        ay += rowH;
      });
      ay += 14;
    });
  }

  const total = canvases.length;
  canvases.forEach((canvas, idx) => {
    const pctx = canvas.getContext('2d');
    pctx.fillStyle = '#94a3b8';
    pctx.font = `600 15px ${PDF_FONT}`;
    pctx.textAlign = 'center';
    pctx.fillText(`${unitLabel}  ·  ${idx + 1} / ${total} 페이지`, A4_W / 2, A4_H - 32);
    pctx.textAlign = 'left';
  });

  return canvases;
};

// --- A4 휴대용 단어장 PDF 캔버스 생성 (반 접는 포켓북 / 잘라 쓰는 단면·양면 카드) ---
const generatePocketPdfCanvases = (
  items,
  { subtitle, unitLabel = DEFAULT_VOCAB_UNIT, pocketLayout = 'fold', doubleSided = false, includeSentence = true, isReading = false }
) => {
  const A4_W = 1240;
  const A4_H = 1754;
  const MARGIN = 52;
  const INNER_W = A4_W - MARGIN * 2;
  const canvases = [];

  if (pocketLayout === 'fold') {
    const rowsPerPage = includeSentence ? 6 : 8;
    const midX = A4_W / 2;
    const halfW = INNER_W / 2;

    for (let start = 0; start < items.length; start += rowsPerPage) {
      const pageItems = items.slice(start, start + rowsPerPage);
      const { canvas, ctx } = createA4Canvas(A4_W, A4_H);
      canvases.push(canvas);

      drawRoundedRect(ctx, MARGIN, 42, INNER_W, 96, 14, '#ecfdf5', '#10b981', 2.5);
      ctx.fillStyle = '#065f46';
      ctx.font = `800 28px ${PDF_FONT}`;
      ctx.fillText(isReading ? '휴대용 영어 읽기 미니북 (반 접기용)' : '휴대용 단어·숙어 미니북 (반 접기용)', MARGIN + 24, 90);
      ctx.fillStyle = '#047857';
      ctx.font = `700 17px ${PDF_FONT}`;
      ctx.fillText(`${unitLabel}  |  ${subtitle}`, MARGIN + 24, 124, INNER_W - 430);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#dc2626';
      ctx.font = `700 15px ${PDF_FONT}`;
      ctx.fillText('가운데 빨간 점선을 따라 반으로 접어 외워요!', MARGIN + INNER_W - 24, 96);
      ctx.textAlign = 'left';

      const topY = 158;
      const availH = A4_H - topY - 58;
      const rowH = Math.floor(availH / rowsPerPage) - 10;

      // 가운데 접는 선
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(midX, topY - 8);
      ctx.lineTo(midX, A4_H - 52);
      ctx.stroke();
      ctx.restore();

      pageItems.forEach((item, idx) => {
        const y = topY + idx * (rowH + 10);
        const globalNo = start + idx + 1;

        drawRoundedRect(ctx, MARGIN, y, INNER_W, rowH, 10, '#ffffff', '#cbd5e1', 1.5);
        // 왼쪽/오른쪽 영역 배경 구분
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(midX + 1, y + 2, halfW - 3, rowH - 4);

        // 왼쪽: 영어/발음/예문
        ctx.fillStyle = '#059669';
        ctx.font = `800 15px ${PDF_FONT}`;
        ctx.fillText(`#${globalNo}${item.isIdiom ? ' ★숙어' : ''}`, MARGIN + 16, y + 26);
        drawReviewBoxes(ctx, midX - 16, y + 22, item.testDate ? `${item.testDate} · 복습` : '복습');

        let ly = y + 60;
        if (!isReading && item.word) {
          ctx.fillStyle = '#0f172a';
          ctx.font = `800 28px ${PDF_FONT}`;
          ctx.fillText(item.word, MARGIN + 16, ly, halfW - 32);
          ly += 30;
          if (item.engMeaning) {
            ctx.fillStyle = '#64748b';
            ctx.font = `600 14px ${PDF_FONT}`;
            ctx.fillText(item.engMeaning, MARGIN + 16, ly, halfW - 32);
            ly += 22;
          }
        }
        if ((includeSentence || isReading) && item.sentence) {
          ctx.fillStyle = '#1e293b';
          ctx.font = `700 ${isReading ? 20 : 17}px ${PDF_FONT}`;
          wrapCanvasText(ctx, item.sentence, halfW - 34).slice(0, 3).forEach((line) => {
            ctx.fillText(line, MARGIN + 16, ly);
            ly += isReading ? 26 : 22;
          });
          if (item.pronunciation) {
            ctx.fillStyle = '#2563eb';
            ctx.font = `600 14px ${PDF_FONT}`;
            ctx.fillText(item.pronunciation, MARGIN + 16, Math.min(y + rowH - 14, ly + 4), halfW - 32);
          }
        }

        // 오른쪽: 한글 뜻 / 해석 / 팁
        let ry = y + 36;
        if (!isReading && item.meaning) {
          ctx.fillStyle = '#1d4ed8';
          ctx.font = `800 26px ${PDF_FONT}`;
          ctx.fillText(item.meaning, midX + 20, ry + 18, halfW - 40);
          ry += 48;
        }
        if ((includeSentence || isReading) && item.korean) {
          ctx.fillStyle = '#334155';
          ctx.font = `700 ${isReading ? 20 : 17}px ${PDF_FONT}`;
          wrapCanvasText(ctx, item.korean, halfW - 40).slice(0, 3).forEach((line) => {
            ctx.fillText(line, midX + 20, ry + 10);
            ry += isReading ? 27 : 23;
          });
        }
        if (item.idiomTip) {
          ctx.fillStyle = '#6d28d9';
          ctx.font = `700 14px ${PDF_FONT}`;
          ctx.fillText(`💡 ${item.idiomTip}`, midX + 20, y + rowH - 18, halfW - 40);
        }
      });
    }
  } else {
    // 잘라 쓰는 단어 카드 (2열 x 4행 = 8장/페이지)
    const COLS = 2;
    const ROWS = 4;
    const perPage = COLS * ROWS;
    const GAP_X = 28;
    const GAP_Y = 28;
    const topY = 128;
    const CARD_W = (INNER_W - GAP_X) / COLS;
    const CARD_H = Math.floor((A4_H - topY - 64 - GAP_Y * (ROWS - 1)) / ROWS);

    const drawCardHeader = (ctx, title, rightNote) => {
      ctx.fillStyle = '#065f46';
      ctx.font = `800 24px ${PDF_FONT}`;
      ctx.fillText(title, MARGIN, 72);
      ctx.fillStyle = '#475569';
      ctx.font = `600 15px ${PDF_FONT}`;
      ctx.fillText(`${unitLabel}  |  ${subtitle}`, MARGIN, 100);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#dc2626';
      ctx.font = `700 14px ${PDF_FONT}`;
      ctx.fillText(rightNote, MARGIN + INNER_W, 88);
      ctx.textAlign = 'left';
    };

    const drawPunchHole = (ctx, cx, cy) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    };

    for (let start = 0; start < items.length; start += perPage) {
      const pageItems = items.slice(start, start + perPage);
      const { canvas: fCanvas, ctx: fctx } = createA4Canvas(A4_W, A4_H);
      canvases.push(fCanvas);
      drawCardHeader(
        fctx,
        doubleSided ? '단어 카드 [앞면] (양면 인쇄용)' : '잘라 쓰는 단어 카드 (단면형)',
        doubleSided ? '긴 쪽 넘김(Long-edge)으로 양면 인쇄 후 점선대로 자르세요!' : '점선을 따라 오려 ○에 구멍을 뚫고 고리에 끼워요!'
      );

      pageItems.forEach((item, idx) => {
        const col = idx % COLS;
        const row = Math.floor(idx / COLS);
        const x = MARGIN + col * (CARD_W + GAP_X);
        const y = topY + row * (CARD_H + GAP_Y);
        const globalNo = start + idx + 1;

        fctx.save();
        fctx.setLineDash([7, 5]);
        drawRoundedRect(fctx, x, y, CARD_W, CARD_H, 16, '#ffffff', '#64748b', 1.8);
        fctx.restore();

        drawPunchHole(fctx, x + 28, y + 28);
        fctx.fillStyle = '#64748b';
        fctx.font = `700 14px ${PDF_FONT}`;
        fctx.fillText(`#${globalNo}${item.testDate ? ` · ${item.testDate}` : ''}${item.isIdiom ? ' · 숙어' : ''}`, x + 48, y + 33);
        drawReviewBoxes(fctx, x + CARD_W - 18, y + 28, '체크');

        let cy = y + 92;
        if (!isReading && item.word) {
          fctx.fillStyle = '#0f172a';
          fctx.font = `800 38px ${PDF_FONT}`;
          fctx.textAlign = 'center';
          fctx.fillText(item.word, x + CARD_W / 2, cy, CARD_W - 44);
          fctx.textAlign = 'left';
          cy += 38;
        }
        if ((includeSentence || isReading) && item.sentence) {
          fctx.fillStyle = '#1e293b';
          fctx.font = `700 ${isReading ? 22 : 18}px ${PDF_FONT}`;
          fctx.textAlign = 'center';
          wrapCanvasText(fctx, item.sentence, CARD_W - 44).slice(0, 3).forEach((line) => {
            fctx.fillText(line, x + CARD_W / 2, cy);
            cy += 26;
          });
          if (item.pronunciation) {
            fctx.fillStyle = '#2563eb';
            fctx.font = `600 14px ${PDF_FONT}`;
            fctx.fillText(item.pronunciation, x + CARD_W / 2, cy + 4, CARD_W - 40);
            cy += 24;
          }
          fctx.textAlign = 'left';
        }

        if (!doubleSided) {
          // 단면형: 카드 하단에 뜻/해석 함께 배치
          fctx.strokeStyle = '#e2e8f0';
          fctx.lineWidth = 1.5;
          fctx.beginPath();
          fctx.moveTo(x + 24, y + CARD_H - 96);
          fctx.lineTo(x + CARD_W - 24, y + CARD_H - 96);
          fctx.stroke();

          fctx.textAlign = 'center';
          if (!isReading && item.meaning) {
            fctx.fillStyle = '#1d4ed8';
            fctx.font = `800 24px ${PDF_FONT}`;
            fctx.fillText(item.meaning, x + CARD_W / 2, y + CARD_H - 62, CARD_W - 40);
          }
          if (item.korean) {
            fctx.fillStyle = '#475569';
            fctx.font = `600 15px ${PDF_FONT}`;
            fctx.fillText(item.korean, x + CARD_W / 2, y + CARD_H - 34, CARD_W - 40);
          }
          if (item.idiomTip) {
            fctx.fillStyle = '#6d28d9';
            fctx.font = `700 13px ${PDF_FONT}`;
            fctx.fillText(`💡 ${item.idiomTip}`, x + CARD_W / 2, y + CARD_H - 12, CARD_W - 36);
          }
          fctx.textAlign = 'left';
        }
      });

      // 양면 인쇄용 뒷면 (좌우 반전 배치 → 긴 쪽 넘김 시 펀치 구멍과 앞/뒷면 일치)
      if (doubleSided) {
        const { canvas: bCanvas, ctx: bctx } = createA4Canvas(A4_W, A4_H);
        canvases.push(bCanvas);
        drawCardHeader(bctx, '단어 카드 [뒷면] (양면 인쇄용)', '앞면과 짝이 맞게 좌우 반전되어 배치되었습니다.');

        pageItems.forEach((item, idx) => {
          const origCol = idx % COLS;
          const col = (COLS - 1) - origCol;
          const row = Math.floor(idx / COLS);
          const x = MARGIN + col * (CARD_W + GAP_X);
          const y = topY + row * (CARD_H + GAP_Y);
          const globalNo = start + idx + 1;

          bctx.save();
          bctx.setLineDash([7, 5]);
          drawRoundedRect(bctx, x, y, CARD_W, CARD_H, 16, '#f8fafc', '#94a3b8', 1.8);
          bctx.restore();

          // 반전된 위치에 구멍 표시
          drawPunchHole(bctx, x + CARD_W - 28, y + 28);
          bctx.fillStyle = '#64748b';
          bctx.font = `700 14px ${PDF_FONT}`;
          bctx.fillText(`#${globalNo} 정답`, x + 22, y + 33);

          bctx.textAlign = 'center';
          let by = y + 102;
          if (!isReading && item.meaning) {
            bctx.fillStyle = '#1d4ed8';
            bctx.font = `800 32px ${PDF_FONT}`;
            bctx.fillText(item.meaning, x + CARD_W / 2, by, CARD_W - 44);
            by += 36;
          }
          if (item.engMeaning) {
            bctx.fillStyle = '#64748b';
            bctx.font = `600 15px ${PDF_FONT}`;
            bctx.fillText(`(${item.engMeaning})`, x + CARD_W / 2, by, CARD_W - 44);
            by += 34;
          }
          if (item.korean) {
            bctx.fillStyle = '#1e293b';
            bctx.font = `700 19px ${PDF_FONT}`;
            wrapCanvasText(bctx, item.korean, CARD_W - 48).slice(0, 3).forEach((line) => {
              bctx.fillText(line, x + CARD_W / 2, by);
              by += 26;
            });
          }
          if (item.idiomTip) {
            bctx.fillStyle = '#6d28d9';
            bctx.font = `700 15px ${PDF_FONT}`;
            bctx.fillText(`💡 ${item.idiomTip}`, x + CARD_W / 2, y + CARD_H - 28, CARD_W - 44);
          }
          bctx.textAlign = 'left';
        });
      }
    }
  }

  const total = canvases.length;
  canvases.forEach((canvas, idx) => {
    const pctx = canvas.getContext('2d');
    pctx.fillStyle = '#94a3b8';
    pctx.font = `600 15px ${PDF_FONT}`;
    pctx.textAlign = 'center';
    pctx.fillText(`${unitLabel}  ·  ${idx + 1} / ${total} 페이지`, A4_W / 2, A4_H - 30);
    pctx.textAlign = 'left';
  });

  return canvases;
};

// --- 화면 미리보기용 4선지 컴포넌트 ---
const FourLineBox = ({ height = 46, traceText = '' }) => (
  <div
    className="relative w-full bg-white border border-slate-300 rounded-md overflow-hidden"
    style={{ height }}
  >
    <div className="absolute left-2 right-2 border-t border-slate-300" style={{ top: '18%' }} />
    <div className="absolute left-2 right-2 border-t border-dashed border-slate-300" style={{ top: '42%' }} />
    <div className="absolute left-2 right-2 border-t-2 border-red-400" style={{ top: '68%' }} />
    <div className="absolute left-2 right-2 border-t border-slate-300" style={{ top: '90%' }} />
    {traceText && (
      <div
        className="absolute left-2.5 right-2.5 text-slate-300 font-bold whitespace-nowrap overflow-hidden text-ellipsis pointer-events-none select-none"
        style={{ top: '26%', fontSize: height > 44 ? '15px' : '13px', lineHeight: 1 }}
      >
        {traceText}
      </div>
    )}
  </div>
);

// --- 에러 바운더리 (예상치 못한 런타임 오류 시에도 백지 화면 방지) ---
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMsg: error?.message || '알 수 없는 오류' };
  }
  componentDidCatch(error, info) {
    console.error('AppErrorBoundary:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-amber-50 flex items-center justify-center p-6 font-sans">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border-2 border-amber-300 p-6 text-center space-y-4">
            <AlertTriangle className="mx-auto text-amber-500" size={48} />
            <h1 className="text-xl font-extrabold text-gray-800">화면을 여는 중 문제가 생겼어요</h1>
            <p className="text-sm text-gray-600 break-words bg-gray-50 p-3 rounded-lg border border-gray-200">
              {this.state.errorMsg}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-md"
            >
              새로고침 하기
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function EnglishStudyApp() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(db));
  const [sentences, setSentences] = useState([]);

  // 읽기 연습 상태
  const [selectedPage, setSelectedPage] = useState(1);
  const [draftEmptyPage, setDraftEmptyPage] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showList, setShowList] = useState(false);

  // 읽기 말하기(음성 인식) 상태
  const [isListening, setIsListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [speakingResult, setSpeakingResult] = useState(null);
  const [speechError, setSpeechError] = useState('');
  const recognitionRef = useRef(null);
  const latestTranscriptRef = useRef('');
  const scoredCurrentSessionRef = useRef(false);
  const [speakingBestScores, setSpeakingBestScores] = useState(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SPEAKING_SCORES_KEY) : null;
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const recordSpeakingScore = (sentenceId, score) => {
    if (sentenceId == null) return;
    setSpeakingBestScores((prev) => {
      const prevBest = Number(prev[sentenceId] ?? -1);
      if (score <= prevBest) return prev;
      const next = { ...prev, [sentenceId]: score };
      try {
        window.localStorage.setItem(SPEAKING_SCORES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // 알림 & 상단 모드
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [mode, setMode] = useState('home'); // 'home' | 'learning' | 'vocab' | 'grammar' | 'worksheet' | 'manage'
  const [homeGreeting, setHomeGreeting] = useState(() => pickNextGreeting());

  // 읽기 연습 관리 상태
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ page: 1, english: '', pronunciation: '', korean: '' });
  const [showConfirmDeletePage, setShowConfirmDeletePage] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [ocrProgress, setOcrProgress] = useState({ status: '', progress: 0 });
  const [draggedPage, setDraggedPage] = useState(null);
  const [isUpdatingOrder, setIsUpdatingOrder] = useState(false);

  // 관리 모드 내부 분리 탭 ('reading': 읽기 연습 관리 | 'vocab': 영단어·숙어 관리)
  const [manageTab, setManageTab] = useState('reading');

  // 영단어·숙어 학습 상태
  const [vocabWords, setVocabWords] = useState(DEFAULT_VOCAB_ITEMS);
  const [, setVocabInitialized] = useState(false);
  const [selectedVocabUnit, setSelectedVocabUnit] = useState(DEFAULT_VOCAB_UNIT);
  const [emptyVocabUnits, setEmptyVocabUnits] = useState([]);
  const [showNewUnitForm, setShowNewUnitForm] = useState(false);
  const [newUnitName, setNewUnitName] = useState('');
  const [showConfirmDeleteUnit, setShowConfirmDeleteUnit] = useState(false);

  const [dailyVocabCount, setDailyVocabCount] = useState(4);
  const [selectedVocabDay, setSelectedVocabDay] = useState(1);
  const [vocabIndex, setVocabIndex] = useState(0);
  const [vocabSubMode, setVocabSubMode] = useState('card'); // 'card' | 'list' | 'quiz'
  const [hideVocabMeaning, setHideVocabMeaning] = useState(false);
  const [masteredVocabIds, setMasteredVocabIds] = useState([]);
  const [dailyVocabLog, setDailyVocabLog] = useState({});
  const [testHistory, setTestHistory] = useState([]);
  const [showConfirmResetVocab, setShowConfirmResetVocab] = useState(false);

  // 영단어 빈칸 퀴즈 상태
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  // 영단어·숙어 관리 CRUD & AI 사진 등록 상태
  const [editingVocabId, setEditingVocabId] = useState(null);
  const [vocabEditForm, setVocabEditForm] = useState({
    unit: DEFAULT_VOCAB_UNIT,
    testDate: getShortTodayDate(),
    word: '',
    meaning: '',
    engMeaning: '',
    isIdiom: false,
    sentence: '',
    pronunciation: '',
    korean: '',
    idiomTip: ''
  });
  const [vocabUploadTarget, setVocabUploadTarget] = useState('new'); // 'new' | 'current'
  const [vocabUploadUnitName, setVocabUploadUnitName] = useState('');
  const [vocabUploadDate, setVocabUploadDate] = useState(getShortTodayDate());
  const [isProcessingVocabImage, setIsProcessingVocabImage] = useState(false);
  const vocabFileInputRef = useRef(null);
  const vocabCameraInputRef = useRef(null);

  // 쓰기 연습지 / 휴대용 PDF / 시험지 프린트 / 온라인 시험 상태
  const [wsSubMode, setWsSubMode] = useState('exam'); // 'writing' | 'pocket' | 'exam' | 'online'
  const [wsScope, setWsScope] = useState('day'); // 'day' | 'date' | 'all' | 'unmastered' | 'missed' | 'reading'
  const [wsTestDate, setWsTestDate] = useState('4/6');
  const [wsRepeatCount, setWsRepeatCount] = useState(4);
  const [wsIncludeSentence, setWsIncludeSentence] = useState(true);
  const [wsIncludeTracing, setWsIncludeTracing] = useState(true);
  const [wsPocketLayout, setWsPocketLayout] = useState('fold'); // 'fold' | 'cards'
  const [wsPocketDoubleSided, setWsPocketDoubleSided] = useState(false);

  const [wsTestType, setWsTestType] = useState('comprehensive');
  const [wsSentenceStyle, setWsSentenceStyle] = useState('scramble'); // 'scramble' | 'full'
  const [wsSentenceCount, setWsSentenceCount] = useState('2'); // '2' | 'all'
  const [wsKeepCapital, setWsKeepCapital] = useState(true);
  const [wsShowHint, setWsShowHint] = useState(true);
  const [wsIncludeAnswerKey, setWsIncludeAnswerKey] = useState(true);
  const [wsSeed, setWsSeed] = useState(0);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // 온라인 시험 상태
  const [onlineTestType, setOnlineTestType] = useState('comprehensive');
  const [onlineQuestions, setOnlineQuestions] = useState([]);
  const [onlineAnswers, setOnlineAnswers] = useState({});
  const [onlineSubmitted, setOnlineSubmitted] = useState(false);
  const [onlineMissedItems, setOnlineMissedItems] = useState([]);
  const [onlineAppliedMastered, setOnlineAppliedMastered] = useState(false);

  // 영문법 학습 & 관리 상태
  const [grammarUnits, setGrammarUnits] = useState(DEFAULT_GRAMMAR_UNITS);
  const [selectedGrammarUnitId, setSelectedGrammarUnitId] = useState(DEFAULT_GRAMMAR_UNITS[0]?.id || 1);
  const [grammarSubTab, setGrammarSubTab] = useState('concepts'); // 'concepts' | 'quiz' | 'answers'
  const [grammarShowTranslation, setGrammarShowTranslation] = useState(true);
  const [grammarUserAnswers, setGrammarUserAnswers] = useState({});
  const [grammarChecked, setGrammarChecked] = useState(false);
  const [grammarCompletedIds, setGrammarCompletedIds] = useState([]);
  const [grammarUploadTarget, setGrammarUploadTarget] = useState('new'); // 'new' | 'current'
  const [grammarUploadUnitName, setGrammarUploadUnitName] = useState('');
  const [grammarUploadAsAnswerPage, setGrammarUploadAsAnswerPage] = useState(false);
  const [grammarSyncVocab, setGrammarSyncVocab] = useState(true);
  const [grammarSyncReading, setGrammarSyncReading] = useState(true);
  const [isProcessingGrammarImage, setIsProcessingGrammarImage] = useState(false);
  const grammarFileInputRef = useRef(null);
  const grammarCameraInputRef = useRef(null);

  // Gemini API 키 상태 (이 기기 localStorage 전용)
  const [geminiApiKey, setGeminiApiKey] = useState(() => getSavedGeminiApiKey());
  const [geminiKeyInput, setGeminiKeyInput] = useState(() => getSavedGeminiApiKey());
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [isTestingGeminiKey, setIsTestingGeminiKey] = useState(false);
  const [geminiKeyPanelOpen, setGeminiKeyPanelOpen] = useState(false);

  // 단원 삭제 확인 팝업 모달 상태 ({ type: 'grammar' | 'vocab' | 'reading', id, label })
  const [deleteConfirmModal, setDeleteConfirmModal] = useState(null);
  const [editingGrammarUnitId, setEditingGrammarUnitId] = useState(null);
  const [grammarUnitForm, setGrammarUnitForm] = useState({
    unit: '',
    topic: '',
    summary: '',
    answerNotes: ''
  });
  const [newGrammarRule, setNewGrammarRule] = useState({
    title: '',
    rule: '',
    example: '',
    pronunciation: '',
    korean: '',
    tip: ''
  });
  const [newGrammarQuestion, setNewGrammarQuestion] = useState({
    question: '',
    optionsText: '',
    answer: '',
    explanation: ''
  });

  // 정답 페이지 비밀번호 잠금 상태
  const [answerLockConfig, setAnswerLockConfig] = useState(null);
  const [answerUnlocked, setAnswerUnlocked] = useState(false);
  const [lockModalMode, setLockModalMode] = useState(null); // null | 'unlock' | 'setup' | 'change' | 'recover' | 'emergency' | 'show_code'
  const [pendingUnlockAction, setPendingUnlockAction] = useState(null);
  const [lockCurrentPw, setLockCurrentPw] = useState('');
  const [lockNewPw, setLockNewPw] = useState('');
  const [lockNewPwConfirm, setLockNewPwConfirm] = useState('');
  const [lockQuestion, setLockQuestion] = useState(SECURITY_QUESTION_PRESETS[0]);
  const [lockAnswer, setLockAnswer] = useState('');
  const [lockRecoveryInput, setLockRecoveryInput] = useState('');
  const [lockUnlockInput, setLockUnlockInput] = useState('');
  const [lockError, setLockError] = useState('');
  const [generatedRecoveryCode, setGeneratedRecoveryCode] = useState('');
  const [emergencyMath, setEmergencyMath] = useState({ a: 14, b: 17 });
  const [emergencyMathInput, setEmergencyMathInput] = useState('');
  const [emergencyPhraseInput, setEmergencyPhraseInput] = useState('');
  const [worksheetAnswersUnlocked, setWorksheetAnswersUnlocked] = useState(false);

  const hasInitializedVocabDayRef = useRef(false);
  const vocabInitRef = useRef(false);
  const rawDbVocabRef = useRef([]);
  const audioRef = useRef(null);

  const showSuccess = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 4000);
  };

  // --- 기기 저장소 백업 헬퍼 ---
  const saveVocabLocal = (patch) => {
    try {
      if (typeof window === 'undefined') return;
      const raw = window.localStorage.getItem(VOCAB_STORAGE_KEY);
      const prev = raw ? JSON.parse(raw) : {};
      window.localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify({ ...prev, ...patch }));
    } catch (error) {
      console.error('기기 저장소 저장 오류:', error);
    }
  };

  const saveReadingLocal = (list) => {
    try {
      if (typeof window === 'undefined') return;
      const sanitized = list.map(({ firestoreId, ...rest }) => rest);
      window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify(sanitized));
    } catch (error) {
      console.error('읽기 연습 기기 저장 오류:', error);
    }
  };

  const persistVocabWordsLocal = (nextWords, initialized = true, unitOverride = null) => {
    const patch = { vocabWords: nextWords, vocabInitialized: initialized };
    if (unitOverride) patch.selectedVocabUnit = unitOverride;
    saveVocabLocal(patch);
  };

  const saveGrammarLocal = (patch) => {
    try {
      if (typeof window === 'undefined') return;
      const raw = window.localStorage.getItem(GRAMMAR_STORAGE_KEY);
      const prev = raw ? JSON.parse(raw) : {};
      window.localStorage.setItem(GRAMMAR_STORAGE_KEY, JSON.stringify({ ...prev, ...patch }));
    } catch (error) {
      console.error('영문법 기기 저장 오류:', error);
    }
  };

  const saveAnswerLockLocal = (config) => {
    try {
      if (typeof window === 'undefined') return;
      if (!config) {
        window.localStorage.removeItem(ANSWER_LOCK_STORAGE_KEY);
      } else {
        window.localStorage.setItem(ANSWER_LOCK_STORAGE_KEY, JSON.stringify(config));
      }
    } catch (error) {
      console.error('비밀번호 설정 저장 오류:', error);
    }
  };

  // 0. 기기 저장소에서 먼저 읽기/단어/영문법/비밀번호 기록 복원 (공유 링크 · 오프라인 대비)
  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const raw = window.localStorage.getItem(VOCAB_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (Array.isArray(saved.masteredIds)) setMasteredVocabIds(saved.masteredIds);
        if ([1, 2, 3, 4, 5].includes(saved.dailyCount)) setDailyVocabCount(saved.dailyCount);
        if (saved.dailyLog && typeof saved.dailyLog === 'object') setDailyVocabLog(saved.dailyLog);
        if (Array.isArray(saved.testHistory)) setTestHistory(saved.testHistory);
        if (saved.vocabInitialized === true && Array.isArray(saved.vocabWords)) {
          vocabInitRef.current = true;
          setVocabInitialized(true);
          setVocabWords(saved.vocabWords);
        }
        if (typeof saved.selectedVocabUnit === 'string' && saved.selectedVocabUnit) {
          setSelectedVocabUnit(saved.selectedVocabUnit);
        }
      }
      const rawGrammar = window.localStorage.getItem(GRAMMAR_STORAGE_KEY);
      const savedGrammar = rawGrammar ? JSON.parse(rawGrammar) : null;
      const ch1UnifiedKey = `kiddo_ch1_unified_v3_${appId}`;
      const alreadyUnifiedV3 = window.localStorage.getItem(ch1UnifiedKey) === '1';

      if (!alreadyUnifiedV3) {
        // 올려주신 책 2개 단원(UNIT 01, UNIT 02)을 영문법 · 영단어·숙어 · 읽기 연습 3개 탭 모두에 통일 적용
        // (직접 추가하신 커스텀 단원은 보존하고, 예전 기본 더미 데이터만 정리)
        const legacyGrammarIds = new Set([1]);
        const existingCustomGrammar = Array.isArray(savedGrammar?.units)
          ? savedGrammar.units.filter(u => !legacyGrammarIds.has(u.id) && u.id !== 101 && u.id !== 102)
          : [];
        const unifiedGrammar = [...CHAPTER1_GRAMMAR_UNITS, ...existingCustomGrammar];
        setGrammarUnits(unifiedGrammar);
        setSelectedGrammarUnitId(CHAPTER1_GRAMMAR_UNITS[0].id);
        saveGrammarLocal({ units: unifiedGrammar });

        const rawVocabObj = raw ? JSON.parse(raw) : {};
        const existingCustomVocab = Array.isArray(rawVocabObj.vocabWords)
          ? rawVocabObj.vocabWords.filter(w =>
              w.unit !== DEFAULT_VOCAB_UNIT &&
              w.unit !== 'CH1. 명사와 관사 (Words)' &&
              w.unit !== CHAPTER1_U1_NAME &&
              w.unit !== CHAPTER1_U2_NAME
            )
          : [];
        const unifiedVocab = [...CHAPTER1_VOCAB_WORDS, ...existingCustomVocab];
        vocabInitRef.current = true;
        setVocabInitialized(true);
        setVocabWords(unifiedVocab);
        setEmptyVocabUnits([]);
        setSelectedVocabUnit(CHAPTER1_U1_NAME);
        persistVocabWordsLocal(unifiedVocab, true, CHAPTER1_U1_NAME);

        if (!db) {
          const unifiedReading = CHAPTER1_READING_SENTENCES.map(r => ({
            id: r.id,
            page: r.page,
            unitName: r.unitName,
            english: r.english,
            pronunciation: r.pronunciation,
            korean: r.korean
          }));
          setSentences(unifiedReading);
          saveReadingLocal(unifiedReading);
          setSelectedPage(1);
        }

        window.localStorage.setItem(ch1UnifiedKey, '1');
        if (Array.isArray(savedGrammar?.completedIds)) {
          setGrammarCompletedIds(savedGrammar.completedIds);
        }
      } else {
        const nextGrammarUnits = Array.isArray(savedGrammar?.units) ? savedGrammar.units : [...CHAPTER1_GRAMMAR_UNITS];
        setGrammarUnits(nextGrammarUnits);
        if (nextGrammarUnits.length > 0) {
          setSelectedGrammarUnitId(nextGrammarUnits[0].id);
        }
        if (Array.isArray(savedGrammar?.completedIds)) {
          setGrammarCompletedIds(savedGrammar.completedIds);
        }

        const rawReading = window.localStorage.getItem(READING_STORAGE_KEY);
        const parsedReading = rawReading ? JSON.parse(rawReading) : [];
        if (!db && Array.isArray(parsedReading)) {
          setSentences(parsedReading);
        }
      }
      const rawLock = window.localStorage.getItem(ANSWER_LOCK_STORAGE_KEY);
      if (rawLock) {
        const parsedLock = JSON.parse(rawLock);
        if (parsedLock && parsedLock.passwordHash) {
          setAnswerLockConfig(parsedLock);
        }
      }
    } catch (error) {
      console.error('기기 저장소 불러오기 오류:', error);
    }
  }, []);

  // 1. Firebase 로그인 (실패 또는 미설정 시에도 4초 안에 로딩 해제)
  useEffect(() => {
    if (!auth || !db) {
      setIsLoading(false);
      return;
    }

    const fallbackTimer = setTimeout(() => {
      setIsLoading(false);
    }, 4000);

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.warn('로그인 실패 (기기 저장소로 동작):', error);
        setIsLoading(false);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setIsLoading(false);
    });
    return () => {
      clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  // 2. Firestore 실시간 불러오기 (읽기 연습 / 영단어·숙어 완전 분리)
  useEffect(() => {
    if (!user || !db) return;

    const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'sentences');
    const unsubscribe = onSnapshot(colRef, (snapshot) => {
      const loadedSentences = snapshot.docs.map(d => ({
        firestoreId: d.id,
        ...d.data()
      }));
      loadedSentences.sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));
      setSentences(loadedSentences);
      saveReadingLocal(loadedSentences);
      setIsLoading(false);
    }, (error) => {
      console.error(error);
      setErrorMessage('읽기 연습 데이터를 불러오는데 실패했습니다.');
      setIsLoading(false);
    });

    const reconcileVocabWords = () => {
      if (rawDbVocabRef.current.length > 0) {
        const sorted = [...rawDbVocabRef.current].sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));
        setVocabWords(sorted);
      } else if (vocabInitRef.current) {
        setVocabWords([]);
      } else {
        setVocabWords(DEFAULT_VOCAB_ITEMS);
      }
    };

    const vocabWordsColRef = collection(db, 'artifacts', appId, 'public', 'data', 'vocab_words');
    const unsubscribeVocabWords = onSnapshot(vocabWordsColRef, (snapshot) => {
      rawDbVocabRef.current = snapshot.docs.map(d => {
        const data = d.data();
        return {
          firestoreId: d.id,
          ...data,
          unit: (data.unit && String(data.unit).trim()) ? String(data.unit).trim() : DEFAULT_VOCAB_UNIT
        };
      });
      reconcileVocabWords();
    }, (error) => {
      console.error('단어장 목록 불러오기 오류:', error);
    });

    const vocabDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'vocab_progress', 'main');
    const unsubscribeVocab = onSnapshot(vocabDocRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const savedIds = Array.isArray(data.masteredIds) ? data.masteredIds : [];
        const savedCount = [1, 2, 3, 4, 5].includes(data.dailyCount) ? data.dailyCount : 4;
        const savedLog = data.dailyLog && typeof data.dailyLog === 'object' ? data.dailyLog : {};
        const savedHistory = Array.isArray(data.testHistory) ? data.testHistory : [];
        setMasteredVocabIds(savedIds);
        setDailyVocabCount(savedCount);
        setDailyVocabLog(savedLog);
        setTestHistory(savedHistory);

        if (data.vocabInitialized === true) {
          vocabInitRef.current = true;
          setVocabInitialized(true);
          reconcileVocabWords();
        }

        if (!hasInitializedVocabDayRef.current) {
          hasInitializedVocabDayRef.current = true;
          const seedSource = rawDbVocabRef.current.length > 0
            ? rawDbVocabRef.current.filter(w => w.unit === DEFAULT_VOCAB_UNIT)
            : DEFAULT_VOCAB_ITEMS;
          const baseList = seedSource.length > 0 ? seedSource : DEFAULT_VOCAB_ITEMS;
          const daysTotal = Math.max(1, Math.ceil(baseList.length / savedCount));
          let nextDay = 1;
          for (let d = 1; d <= daysTotal; d++) {
            const slice = baseList.slice((d - 1) * savedCount, d * savedCount);
            if (!slice.every(item => savedIds.includes(item.id))) {
              nextDay = d;
              break;
            }
          }
          setSelectedVocabDay(nextDay);
        }
      }
    }, (error) => {
      console.error('단어 진도 불러오기 오류:', error);
    });

    return () => {
      unsubscribe();
      unsubscribeVocabWords();
      unsubscribeVocab();
    };
  }, [user]);

  // --- 읽기 페이지 목록 계산 ---
  const availablePages = [...new Set(sentences.map(s => Number(s.page) || 1))].sort((a, b) => a - b);
  const displayedReadingPages = (mode === 'manage' && manageTab === 'reading' && draftEmptyPage && !availablePages.includes(draftEmptyPage))
    ? [...availablePages, draftEmptyPage].sort((a, b) => a - b)
    : availablePages;
  const filteredSentences = sentences.filter(s => (Number(s.page) || 1) === selectedPage);

  useEffect(() => {
    if (availablePages.length > 0 && !availablePages.includes(selectedPage) && selectedPage !== draftEmptyPage) {
      setSelectedPage(availablePages[0]);
    }
  }, [availablePages.join(','), selectedPage, draftEmptyPage]);

  useEffect(() => {
    setCurrentIndex(0);
    setShowConfirmDeletePage(false);
  }, [selectedPage]);

  // --- 단어장 세트(Unit) 목록 및 현재 선택 세트 계산 ---
  const vocabUnits = [
    ...new Set([
      ...vocabWords.map(w => (w.unit && String(w.unit).trim()) ? String(w.unit).trim() : DEFAULT_VOCAB_UNIT),
      ...emptyVocabUnits
    ])
  ];
  const vocabUnitsKey = vocabUnits.join('||');
  const activeUnitName = vocabUnits.includes(selectedVocabUnit)
    ? selectedVocabUnit
    : (vocabUnits[0] || '');
  const activeUnitWords = activeUnitName
    ? vocabWords.filter(w => ((w.unit && String(w.unit).trim()) ? String(w.unit).trim() : DEFAULT_VOCAB_UNIT) === activeUnitName)
    : [];
  const activeUnitTestDates = [...new Set(activeUnitWords.map(w => w.testDate).filter(Boolean))];
  const activeUnitIdiomCount = activeUnitWords.filter(w => w.isIdiom).length;

  useEffect(() => {
    if (vocabUnits.length > 0 && !vocabUnits.includes(selectedVocabUnit)) {
      setSelectedVocabUnit(vocabUnits[0]);
    }
    setShowConfirmDeleteUnit(false);
  }, [vocabUnitsKey, selectedVocabUnit]);

  useEffect(() => {
    if (activeUnitTestDates.length > 0 && !activeUnitTestDates.includes(wsTestDate)) {
      setWsTestDate(activeUnitTestDates[0]);
    }
  }, [activeUnitName, activeUnitTestDates.join(','), wsTestDate]);

  // --- 매일 단어 & 숙어 학습 계산 ---
  const totalVocabDays = Math.max(1, Math.ceil(activeUnitWords.length / dailyVocabCount));
  const safeVocabDay = Math.min(Math.max(1, selectedVocabDay), totalVocabDays);
  const currentDayWords = activeUnitWords.slice((safeVocabDay - 1) * dailyVocabCount, safeVocabDay * dailyVocabCount);
  const currentVocab = currentDayWords[vocabIndex] || currentDayWords[0];
  const todayKey = getTodayKey();
  const todayDoneIds = Array.isArray(dailyVocabLog[todayKey]) ? dailyVocabLog[todayKey] : [];
  const unitMasteredCount = activeUnitWords.filter(w => masteredVocabIds.includes(w.id)).length;
  const dayMasteredCount = currentDayWords.filter(w => masteredVocabIds.includes(w.id)).length;
  const isCurrentDayComplete = currentDayWords.length > 0 && dayMasteredCount === currentDayWords.length;

  useEffect(() => {
    if (selectedVocabDay > totalVocabDays) {
      setSelectedVocabDay(totalVocabDays);
    }
    setVocabIndex(0);
  }, [dailyVocabCount, totalVocabDays, selectedVocabDay]);

  useEffect(() => {
    setVocabIndex(0);
    setHideVocabMeaning(false);
  }, [selectedVocabDay]);

  // --- TTS 음성 듣기 (Google TTS 실패 시 브라우저 음성 합성 자동 전환) ---
  const speak = (text, rate = 0.95) => {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    setErrorMessage('');

    const fallbackSpeech = () => {
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(cleanText);
          utter.lang = 'en-US';
          utter.rate = rate;
          window.speechSynthesis.speak(utter);
          return true;
        }
      } catch {
        // 무시
      }
      return false;
    };

    try {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (rate < 0.85 && fallbackSpeech()) {
        return;
      }
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-US&q=${encodeURIComponent(cleanText)}`;
      const audio = new Audio(ttsUrl);
      audio.playbackRate = rate;
      audioRef.current = audio;
      audio.play().catch(() => {
        if (!fallbackSpeech()) {
          setErrorMessage('소리 재생이 차단되었습니다. 버튼을 다시 눌러주세요.');
        }
      });
    } catch {
      if (!fallbackSpeech()) {
        setErrorMessage('음성을 불러오는 중 문제가 발생했습니다.');
      }
    }
  };

  // --- 단어 진도 / 시드 보존 ---
  const ensureVocabSeededInDb = async () => {
    if (!user || !db || vocabInitRef.current) return;
    const batch = writeBatch(db);
    DEFAULT_VOCAB_ITEMS.forEach((item) => {
      const ref = doc(db, 'artifacts', appId, 'public', 'data', 'vocab_words', `w_${item.id}`);
      batch.set(ref, item);
    });
    const progressRef = doc(db, 'artifacts', appId, 'public', 'data', 'vocab_progress', 'main');
    batch.set(progressRef, { vocabInitialized: true, updatedAt: Date.now() }, { merge: true });
    await batch.commit();
    rawDbVocabRef.current = DEFAULT_VOCAB_ITEMS.map(item => ({ firestoreId: `w_${item.id}`, ...item }));
    vocabInitRef.current = true;
    setVocabInitialized(true);
  };

  const saveVocabProgress = async (nextIds, nextCount = dailyVocabCount, nextLog = dailyVocabLog, nextHistory = testHistory) => {
    saveVocabLocal({
      masteredIds: nextIds,
      dailyCount: nextCount,
      dailyLog: nextLog,
      testHistory: nextHistory
    });
    if (!user || !db) return;
    try {
      const vocabDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'vocab_progress', 'main');
      await setDoc(vocabDocRef, {
        masteredIds: nextIds,
        dailyCount: nextCount,
        dailyLog: nextLog,
        testHistory: nextHistory,
        updatedAt: Date.now()
      }, { merge: true });
    } catch (error) {
      console.error('진도 저장 오류:', error);
    }
  };

  // --- 빈칸 퀴즈 생성 ---
  const startDayQuiz = (dayWords) => {
    const withSent = dayWords.filter(w => String(w.sentence || '').trim() !== '');
    if (withSent.length === 0) {
      setQuizQuestions([]);
      setQuizDone(false);
      return;
    }
    const pool = activeUnitWords.length >= 4
      ? activeUnitWords
      : (vocabWords.length >= 4 ? vocabWords : DEFAULT_VOCAB_ITEMS);
    const shuffled = [...withSent].sort(() => Math.random() - 0.5);
    const built = shuffled.map(target => {
      const sameDayOthers = dayWords.filter(w => w.id !== target.id);
      const extraOthers = pool.filter(w => w.id !== target.id && !sameDayOthers.some(o => o.id === w.id));
      const distractors = [
        ...sameDayOthers.sort(() => Math.random() - 0.5),
        ...extraOthers.sort(() => Math.random() - 0.5)
      ].slice(0, 3);
      const choices = [target, ...distractors].sort(() => Math.random() - 0.5);
      return { target, choices };
    });
    setQuizQuestions(built);
    setQuizIndex(0);
    setQuizSelected(null);
    setQuizScore(0);
    setQuizDone(false);
  };

  useEffect(() => {
    if (mode === 'vocab' && vocabSubMode === 'quiz' && currentDayWords.length > 0) {
      startDayQuiz(currentDayWords);
    }
  }, [mode, vocabSubMode, safeVocabDay, dailyVocabCount, activeUnitName, activeUnitWords.length]);

  // --- 쓰기 연습지 / 휴대용 PDF / 시험지 / 온라인 시험 계산 ---
  const isPocketReading = wsSubMode === 'pocket' && wsScope === 'reading';
  const isGrammarScope = wsScope === 'grammar';
  const readingPocketItems = filteredSentences.map((s, idx) => ({
    id: s.id ?? `r-${idx}`,
    word: '',
    meaning: '',
    engMeaning: '',
    testDate: `${selectedPage}p`,
    isIdiom: false,
    sentence: s.english || '',
    pronunciation: s.pronunciation || '',
    korean: s.korean || '',
    idiomTip: ''
  }));

  const activeGrammarUnit = grammarUnits.find(u => u.id === selectedGrammarUnitId) || grammarUnits[0] || null;

  const grammarWorksheetItems = (() => {
    if (!activeGrammarUnit) return [];
    if (wsSubMode === 'writing' || wsSubMode === 'pocket') {
      return (activeGrammarUnit.rules || []).map((r, idx) => ({
        id: `gr-${activeGrammarUnit.id}-${idx}`,
        word: r.title || `핵심 ${idx + 1}`,
        meaning: r.rule || '',
        engMeaning: '',
        testDate: activeGrammarUnit.unit || '영문법',
        isIdiom: false,
        sentence: r.example || '',
        pronunciation: r.pronunciation || '',
        korean: r.korean || '',
        idiomTip: r.tip || ''
      }));
    }
    return (activeGrammarUnit.questions || []).map((q, idx) => ({
      id: `gq-${activeGrammarUnit.id}-${q.id ?? idx}`,
      word: q.answer || '',
      meaning: q.question || '',
      engMeaning: '',
      testDate: activeGrammarUnit.unit || '영문법',
      isIdiom: false,
      sentence: q.question || '',
      pronunciation: '',
      korean: q.explanation || '',
      idiomTip: q.explanation || ''
    }));
  })();

  useEffect(() => {
    if (wsSubMode !== 'pocket' && wsScope === 'reading') {
      setWsScope('day');
    }
  }, [wsSubMode, wsScope]);

  const wsBaseItems = (() => {
    if (isPocketReading) return readingPocketItems;
    if (isGrammarScope) return grammarWorksheetItems;
    if (wsScope === 'day') return currentDayWords;
    if (wsScope === 'date') return activeUnitWords.filter(w => w.testDate === wsTestDate);
    if (wsScope === 'unmastered') return activeUnitWords.filter(w => !masteredVocabIds.includes(w.id));
    if (wsScope === 'missed') return onlineMissedItems;
    return activeUnitWords;
  })();

  const wsUnitLabel = isPocketReading
    ? 'Kiddo English'
    : isGrammarScope
    ? (activeGrammarUnit?.unit || 'Kiddo English 영문법')
    : (activeUnitName || 'Kiddo English 단어장');

  const wsSubtitle = (() => {
    if (isPocketReading) return `읽기 ${selectedPage}페이지 (${readingPocketItems.length}문장)`;
    if (isGrammarScope) {
      return wsSubMode === 'writing' || wsSubMode === 'pocket'
        ? `영문법 규칙·예문 (${grammarWorksheetItems.length}개)`
        : `영문법 확인 문제 (${grammarWorksheetItems.length}문항)`;
    }
    if (wsScope === 'day') return `Day ${safeVocabDay} (${currentDayWords.length}개)`;
    if (wsScope === 'date') return `${wsTestDate} 시험 범위 (${wsBaseItems.length}개)`;
    if (wsScope === 'unmastered') return `미암기 단어 복습 (${wsBaseItems.length}개)`;
    if (wsScope === 'missed') return `직전 시험 오답 복습 (${wsBaseItems.length}개)`;
    return `전체 단어·숙어 (${activeUnitWords.length}개)`;
  })();

  const wsDistractorPool = vocabWords.length >= 4 ? vocabWords : DEFAULT_VOCAB_ITEMS;
  const wsTestItems = seededShuffle(wsBaseItems, wsSeed);
  const wsExamSections = buildExamSections(wsBaseItems, {
    testType: wsTestType,
    sentenceStyle: wsSentenceStyle,
    sentenceCount: wsSentenceCount,
    seed: wsSeed,
    keepCapital: wsKeepCapital,
    distractorPool: wsDistractorPool
  });

  const handleOpenWorksheetForDay = (subMode) => {
    setWsScope('day');
    setWsSubMode(subMode);
    setMode('worksheet');
  };

  const handleDownloadPdf = async (kind, customItems = null, customSubtitle = null) => {
    const targetItems = customItems || (kind === 'exam' ? wsTestItems : wsBaseItems);
    const targetSubtitle = customSubtitle || wsSubtitle;
    if (!targetItems || targetItems.length === 0) {
      setErrorMessage('PDF로 만들 단어가 없습니다. 범위를 다시 선택해 주세요.');
      return;
    }

    setIsGeneratingPdf(true);
    setErrorMessage('');
    try {
      if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const canvases = kind === 'writing'
        ? generateWritingWorksheetCanvases(targetItems, {
            subtitle: targetSubtitle,
            unitLabel: wsUnitLabel,
            repeatCount: wsRepeatCount,
            includeSentence: wsIncludeSentence,
            includeTracing: wsIncludeTracing
          })
        : kind === 'pocket'
        ? generatePocketPdfCanvases(targetItems, {
            subtitle: targetSubtitle,
            unitLabel: wsUnitLabel,
            pocketLayout: wsPocketLayout,
            doubleSided: wsPocketDoubleSided,
            includeSentence: wsIncludeSentence,
            isReading: isPocketReading
          })
        : generateTestSheetCanvases(targetItems, {
            subtitle: targetSubtitle,
            unitLabel: wsUnitLabel,
            testType: wsTestType,
            showHint: wsShowHint,
            includeAnswerKey: wsIncludeAnswerKey,
            sections: customItems ? null : wsExamSections,
            sentenceStyle: wsSentenceStyle,
            sentenceCount: wsSentenceCount,
            seed: wsSeed,
            keepCapital: wsKeepCapital,
            distractorPool: wsDistractorPool
          });

      const pdfBlob = buildPdfFromCanvases(canvases);
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      const kindLabel = kind === 'writing' ? '쓰기연습지' : kind === 'pocket' ? '휴대용단어장' : '시험지';
      const safeName = `${kindLabel}_${wsUnitLabel}_${targetSubtitle}`
        .replace(/[\\/:*?"<>|]/g, '_')
        .replace(/\s+/g, '_');
      link.href = url;
      link.download = `${safeName}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showSuccess(`📄 '${kindLabel}' PDF 파일 다운로드가 시작되었습니다!`);
    } catch (error) {
      console.error('PDF 생성 오류:', error);
      setErrorMessage('PDF를 만드는 중 오류가 발생했습니다. 인쇄하기 버튼을 이용해 보세요.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // --- 온라인 시험 로직 ---
  const buildOnlineExam = (sourceItems, type = onlineTestType, shuffle = true) => {
    const seed = shuffle ? Math.floor(Math.random() * 100000) + 1 : 0;
    const sections = buildExamSections(sourceItems, {
      testType: type,
      sentenceStyle: wsSentenceStyle,
      sentenceCount: wsSentenceCount,
      seed,
      keepCapital: wsKeepCapital,
      distractorPool: wsDistractorPool
    });
    const flattened = sections.flatMap((sec) =>
      sec.questions.map((q) => ({
        ...q,
        type: q.qType,
        sectionId: sec.id,
        sectionTitle: sec.title,
        sectionDesc: sec.desc
      }))
    );
    setOnlineQuestions(flattened);
    setOnlineAnswers({});
    setOnlineSubmitted(false);
    setOnlineAppliedMastered(false);
  };

  useEffect(() => {
    if (mode === 'worksheet' && wsSubMode === 'online') {
      buildOnlineExam(wsBaseItems, onlineTestType, true);
    }
  }, [
    mode,
    wsSubMode,
    wsScope,
    wsTestDate,
    safeVocabDay,
    dailyVocabCount,
    onlineTestType,
    wsSentenceStyle,
    wsSentenceCount,
    wsKeepCapital,
    activeUnitName,
    activeUnitWords.length
  ]);

  const handleSubmitOnlineExam = async () => {
    if (onlineQuestions.length === 0) return;
    let correctCount = 0;
    const missedMap = new Map();
    onlineQuestions.forEach((q) => {
      const ok = checkOnlineAnswer(q, onlineAnswers[q.qid]);
      if (ok) {
        correctCount += 1;
      } else {
        missedMap.set(q.item.id, q.item);
      }
    });
    const missedList = [...missedMap.values()];
    setOnlineMissedItems(missedList);
    setOnlineSubmitted(true);

    const record = {
      id: Date.now(),
      date: getShortTodayDate(),
      unit: activeUnitName,
      scope: wsSubtitle,
      type: getExamTypeLabel(onlineTestType, wsSentenceStyle),
      score: correctCount,
      total: onlineQuestions.length
    };
    const nextHistory = [record, ...testHistory].slice(0, 10);
    setTestHistory(nextHistory);
    await saveVocabProgress(masteredVocabIds, dailyVocabCount, dailyVocabLog, nextHistory);
    showSuccess(`채점 완료! ${onlineQuestions.length}문제 중 ${correctCount}문제를 맞혔어요!`);
  };

  const handleApplyOnlineMastered = async () => {
    if (onlineAppliedMastered) return;
    const wrongIds = new Set(onlineQuestions.filter(q => !checkOnlineAnswer(q, onlineAnswers[q.qid])).map(q => q.item.id));
    const fullyCorrectIds = [...new Set(onlineQuestions.map(q => q.item.id))].filter(id => !wrongIds.has(id));
    if (fullyCorrectIds.length === 0) {
      setErrorMessage('모두 맞힌 단어가 아직 없어요. 다시 한 번 도전해 보세요!');
      return;
    }
    const nextIds = [...new Set([...masteredVocabIds, ...fullyCorrectIds])];
    const currentTodayIds = Array.isArray(dailyVocabLog[todayKey]) ? dailyVocabLog[todayKey] : [];
    const nextTodayIds = [...new Set([...currentTodayIds, ...fullyCorrectIds])];
    const nextLog = { ...dailyVocabLog, [todayKey]: nextTodayIds };
    setMasteredVocabIds(nextIds);
    setDailyVocabLog(nextLog);
    setOnlineAppliedMastered(true);
    await saveVocabProgress(nextIds, dailyVocabCount, nextLog, testHistory);
    showSuccess(`✅ 맞힌 ${fullyCorrectIds.length}개 단어를 '외웠어요'에 체크했습니다!`);
  };

  // --- 관리 탭 이동 & 단어장 세트 선택 ---
  const handleOpenManage = (targetTab) => {
    setManageTab(targetTab);
    setEditingId(null);
    setEditingVocabId(null);
    setShowConfirmDeletePage(false);
    setShowConfirmDeleteUnit(false);
    setMode('manage');
  };

  const handleSelectVocabUnit = (unitName) => {
    setSelectedVocabUnit(unitName);
    setSelectedVocabDay(1);
    setVocabIndex(0);
    setEditingVocabId(null);
    setShowConfirmDeleteUnit(false);
    setShowConfirmResetVocab(false);
    setOnlineMissedItems([]);
    if (wsScope === 'missed') setWsScope('day');
    saveVocabLocal({ selectedVocabUnit: unitName });
  };

  const handleCreateEmptyUnit = () => {
    const trimmed = newUnitName.trim();
    if (!trimmed) {
      setErrorMessage('새 단어장 이름을 입력해주세요! (예: Unit 1-2, 5월 1주차)');
      return;
    }
    if (vocabUnits.includes(trimmed)) {
      handleSelectVocabUnit(trimmed);
      setNewUnitName('');
      setShowNewUnitForm(false);
      showSuccess(`'${trimmed}' 단어장이 이미 있어서 바로 선택했습니다.`);
      return;
    }
    setEmptyVocabUnits(prev => [...prev, trimmed]);
    setSelectedVocabUnit(trimmed);
    setVocabUploadTarget('current');
    setNewUnitName('');
    setShowNewUnitForm(false);
    setEditingVocabId(null);
    showSuccess(`✨ '${trimmed}' 단어장을 만들었습니다! 사진을 올리거나 직접 단어를 추가해 보세요.`);
  };

  // --- 읽기 연습 탐색 & CRUD ---
  // --- 읽기 말하기(Web Speech API) 핸들러 ---
  const resetSpeakingFeedback = () => {
    try {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
    } catch {
      // ignore
    }
    setIsListening(false);
    setSpokenText('');
    setSpeakingResult(null);
    setSpeechError('');
  };

  useEffect(() => {
    resetSpeakingFeedback();
  }, [currentIndex, selectedPage, mode]);

  const evaluateSpokenSentence = (targetSentence, spokenSentence) => {
    const cleanWord = (w) => String(w || '').toLowerCase().replace(/[^a-z0-9']/g, '');
    const targetRawWords = String(targetSentence || '').trim().split(/\s+/).filter(Boolean);
    const spokenSet = new Set(
      String(spokenSentence || '')
        .trim()
        .split(/\s+/)
        .map(cleanWord)
        .filter(Boolean)
    );
    const wordResults = targetRawWords.map((raw) => {
      const norm = cleanWord(raw);
      return { text: raw, ok: !norm || spokenSet.has(norm) };
    });
    const total = wordResults.length || 1;
    const hit = wordResults.filter((w) => w.ok).length;
    const score = Math.round((hit / total) * 100);
    return { score, words: wordResults };
  };

  const handleToggleSpeaking = (targetSentence) => {
    setSpeechError('');
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognitionCtor = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;

    if (!SpeechRecognitionCtor) {
      setSpeechError('이 브라우저에서는 음성 인식을 지원하지 않아요. 크롬(Chrome)이나 사파리(Safari)에서 시도해 주세요!');
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setSpokenText('');
        setSpeakingResult(null);
        latestTranscriptRef.current = '';
        scoredCurrentSessionRef.current = false;
      };

      recognition.onresult = (event) => {
        const chunks = [];
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const piece = String(event.results[i]?.[0]?.transcript || '').trim();
          if (piece) chunks.push(piece);
          if (event.results[i]?.isFinal) hasFinal = true;
        }
        const trimmed = chunks.join(' ').trim();
        if (trimmed) {
          latestTranscriptRef.current = trimmed;
          setSpokenText(trimmed);
          if (hasFinal && !scoredCurrentSessionRef.current) {
            scoredCurrentSessionRef.current = true;
            const evalRes = evaluateSpokenSentence(targetSentence, trimmed);
            setSpeakingResult(evalRes);
            if (currentSentence?.id != null) {
              recordSpeakingScore(currentSentence.id, evalRes.score);
            }
          }
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setSpeechError('마이크 권한이 차단되어 있어요. 브라우저 주소창 옆에서 마이크를 허용해 주세요!');
        } else if (event.error === 'no-speech') {
          setSpeechError('목소리가 들리지 않았어요. 조금 더 크게 읽어 주세요!');
        } else if (event.error !== 'aborted') {
          setSpeechError('음성 인식 중 문제가 생겼어요. 다시 눌러서 말해 주세요.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        // 모바일 브라우저에서 isFinal 없이 종료되는 경우에도 마지막 인식 문장으로 즉시 채점
        const fallbackText = latestTranscriptRef.current.trim();
        if (fallbackText && !scoredCurrentSessionRef.current) {
          scoredCurrentSessionRef.current = true;
          const evalRes = evaluateSpokenSentence(targetSentence, fallbackText);
          setSpeakingResult(evalRes);
          if (currentSentence?.id != null) {
            recordSpeakingScore(currentSentence.id, evalRes.score);
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechError('마이크를 시작하지 못했어요. 다시 시도해 주세요.');
    }
  };

  const handleNext = () => {
    if (currentIndex < filteredSentences.length - 1) setCurrentIndex(currentIndex + 1);
  };
  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const handleAddNew = () => {
    setEditingId('new');
    setEditForm({ page: selectedPage, english: '', pronunciation: '', korean: '' });
  };

  const handleEdit = (sentence) => {
    setEditingId(sentence.id);
    setEditForm({
      page: sentence.page || 1,
      english: sentence.english || '',
      pronunciation: sentence.pronunciation || '',
      korean: sentence.korean || ''
    });
  };

  const handleDelete = async (id, firestoreId) => {
    try {
      if (user && db && firestoreId) {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'sentences', firestoreId));
      } else {
        const nextReading = sentences.filter(s => s.id !== id);
        setSentences(nextReading);
        saveReadingLocal(nextReading);
      }
      showSuccess('문장이 삭제되었습니다.');
    } catch (error) {
      console.error(error);
      setErrorMessage('삭제 중 오류가 발생했습니다.');
    }
  };

  const handleDeletePage = async (pageToDelete) => {
    const sentencesToDelete = sentences.filter(s => (Number(s.page) || 1) === pageToDelete);
    if (sentencesToDelete.length === 0) {
      if (draftEmptyPage === pageToDelete) {
        setDraftEmptyPage(null);
        setSelectedPage(availablePages[0] || 1);
      }
      setShowConfirmDeletePage(false);
      return;
    }

    setIsLoading(true);
    try {
      if (user && db) {
        await Promise.all(
          sentencesToDelete.map(s =>
            s.firestoreId
              ? deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'sentences', s.firestoreId))
              : Promise.resolve()
          )
        );
      } else {
        const nextReading = sentences.filter(s => (Number(s.page) || 1) !== pageToDelete);
        setSentences(nextReading);
        saveReadingLocal(nextReading);
      }
      if (draftEmptyPage === pageToDelete) setDraftEmptyPage(null);
      showSuccess(`${pageToDelete}페이지가 통째로 삭제되었습니다.`);
      setShowConfirmDeletePage(false);
    } catch (error) {
      console.error(error);
      setErrorMessage('페이지 삭제 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!editForm.english.trim()) {
      setErrorMessage('영어 문장을 입력해주세요!');
      return;
    }
    const targetPage = Math.max(1, Number(editForm.page) || 1);

    try {
      if (user && db) {
        const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'sentences');
        if (editingId === 'new') {
          await addDoc(colRef, {
            id: Date.now(),
            page: targetPage,
            english: editForm.english.trim(),
            pronunciation: editForm.pronunciation.trim(),
            korean: editForm.korean.trim()
          });
          showSuccess('새 문장이 저장되었습니다!');
        } else {
          const target = sentences.find(s => s.id === editingId);
          if (target && target.firestoreId) {
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'sentences', target.firestoreId), {
              page: targetPage,
              english: editForm.english.trim(),
              pronunciation: editForm.pronunciation.trim(),
              korean: editForm.korean.trim()
            });
            showSuccess('문장이 수정되었습니다!');
          }
        }
      } else {
        if (editingId === 'new') {
          const nextReading = [
            ...sentences,
            {
              id: Date.now(),
              page: targetPage,
              english: editForm.english.trim(),
              pronunciation: editForm.pronunciation.trim(),
              korean: editForm.korean.trim()
            }
          ];
          setSentences(nextReading);
          saveReadingLocal(nextReading);
          showSuccess('새 문장이 기기에 저장되었습니다!');
        } else {
          const nextReading = sentences.map(s =>
            s.id === editingId
              ? {
                  ...s,
                  page: targetPage,
                  english: editForm.english.trim(),
                  pronunciation: editForm.pronunciation.trim(),
                  korean: editForm.korean.trim()
                }
              : s
          );
          setSentences(nextReading);
          saveReadingLocal(nextReading);
          showSuccess('문장이 수정되었습니다!');
        }
      }
      if (draftEmptyPage === targetPage) setDraftEmptyPage(null);
      setEditingId(null);
    } catch (error) {
      console.error(error);
      setErrorMessage('저장 중 오류가 발생했습니다.');
    }
  };

  const handleLoadExamples = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      if (user && db) {
        const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'sentences');
        for (let i = 0; i < allSentencesData.length; i++) {
          await addDoc(colRef, { id: Date.now() + i, ...allSentencesData[i] });
        }
      } else {
        const baseId = Date.now();
        const seeded = allSentencesData.map((row, i) => ({ id: baseId + i, ...row }));
        setSentences(seeded);
        saveReadingLocal(seeded);
      }
      setDraftEmptyPage(null);
      setSelectedPage(1);
      setCurrentIndex(0);
      showSuccess('✨ 기본 읽기 예제(1, 2페이지)가 불러와졌습니다!');
    } catch (error) {
      console.error(error);
      setErrorMessage('예제를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- 읽기 페이지 드래그 앤 드롭 순서 변경 ---
  const handleDragStart = (e, page) => {
    if (mode !== 'manage' || manageTab !== 'reading') return;
    setDraggedPage(page);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, targetPage) => {
    e.preventDefault();
    if (mode !== 'manage' || manageTab !== 'reading' || !draggedPage || draggedPage === targetPage) {
      setDraggedPage(null);
      return;
    }

    setIsUpdatingOrder(true);
    setErrorMessage('');

    try {
      const newPageOrder = [...availablePages];
      const draggedIndex = newPageOrder.indexOf(draggedPage);
      const targetIndex = newPageOrder.indexOf(targetPage);
      if (draggedIndex === -1 || targetIndex === -1) {
        setDraggedPage(null);
        setIsUpdatingOrder(false);
        return;
      }
      newPageOrder.splice(draggedIndex, 1);
      newPageOrder.splice(targetIndex, 0, draggedPage);

      if (user && db) {
        const batch = writeBatch(db);
        sentences.forEach(sentence => {
          const oldPageNum = Number(sentence.page) || 1;
          const newPageNum = newPageOrder.indexOf(oldPageNum) + 1;
          if (newPageNum > 0 && oldPageNum !== newPageNum && sentence.firestoreId) {
            const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'sentences', sentence.firestoreId);
            batch.update(docRef, { page: newPageNum });
          }
        });
        await batch.commit();
      } else {
        const nextReading = sentences.map(sentence => {
          const oldPageNum = Number(sentence.page) || 1;
          const newPageNum = newPageOrder.indexOf(oldPageNum) + 1;
          return newPageNum > 0 ? { ...sentence, page: newPageNum } : sentence;
        });
        setSentences(nextReading);
        saveReadingLocal(nextReading);
      }

      const newSelectedPageIdx = newPageOrder.indexOf(selectedPage) + 1;
      if (newSelectedPageIdx > 0) setSelectedPage(newSelectedPageIdx);
      showSuccess('페이지 순서가 깔끔하게 정리되었습니다! ✨');
    } catch (error) {
      console.error(error);
      setErrorMessage('순서 변경 중 오류가 발생했습니다.');
    } finally {
      setDraggedPage(null);
      setIsUpdatingOrder(false);
    }
  };

  // --- 읽기 책 사진 인식 (Gemini 키 있으면 AI 정밀 분석, 없으면 기기 OCR) ---
  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessingImage(true);
    setErrorMessage('');
    const activeKey = geminiApiKey.trim();

    try {
      let newSentences = [];
      let usedGemini = false;

      if (activeKey) {
        setOcrProgress({ status: 'Gemini AI가 문장·발음·해석을 분석 중...', progress: 50 });
        const parsed = await analyzeReadingWithGemini(file, activeKey);
        newSentences = Array.isArray(parsed) ? parsed.filter(r => r && r.english) : [];
        usedGemini = true;
      } else {
        setOcrProgress({ status: '문자 인식 준비 중...', progress: 5 });
        const extractedText = await runLocalOcr(file, {
          lang: 'eng+kor',
          onProgress: setOcrProgress
        });
        newSentences = parseReadingSentencesFromText(extractedText);
      }

      if (newSentences.length === 0) {
        setErrorMessage('사진에서 영어 문장을 찾지 못했어요. 밝은 곳에서 글자가 크게 보이도록 다시 찍어 주세요.');
        return;
      }

      const currentPages = [...new Set(sentences.map(s => Number(s.page) || 1))];
      const nextNewPage = currentPages.length > 0 ? Math.max(...currentPages) + 1 : 1;

      if (user && db) {
        const colRef = collection(db, 'artifacts', appId, 'public', 'data', 'sentences');
        for (let i = 0; i < newSentences.length; i++) {
          await addDoc(colRef, {
            id: Date.now() + i,
            page: nextNewPage,
            english: newSentences[i].english,
            pronunciation: newSentences[i].pronunciation || '',
            korean: newSentences[i].korean || ''
          });
        }
      } else {
        const baseId = Date.now();
        const added = newSentences.map((row, i) => ({
          id: baseId + i,
          page: nextNewPage,
          english: row.english,
          pronunciation: row.pronunciation || '',
          korean: row.korean || ''
        }));
        const nextReading = [...sentences, ...added];
        setSentences(nextReading);
        saveReadingLocal(nextReading);
      }

      setDraftEmptyPage(null);
      setSelectedPage(nextNewPage);
      showSuccess(`🎉 ${usedGemini ? 'Gemini AI' : '기기'} 분석 완료! 새로운 ${nextNewPage}페이지에 ${newSentences.length}개의 문장이 추가되었습니다!`);
    } catch (err) {
      console.error(err);
      setErrorMessage(String(err?.message || '사진 분석 중 오류가 발생했습니다. 글자가 선명하게 보이는 사진으로 다시 시도해 주세요.'));
    } finally {
      setIsProcessingImage(false);
      setOcrProgress({ status: '', progress: 0 });
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  // --- 영단어·숙어 학습 제어 ---
  const handleChangeDailyCount = async (count) => {
    setDailyVocabCount(count);
    const daysTotal = Math.max(1, Math.ceil(activeUnitWords.length / count));
    let nextDay = 1;
    for (let d = 1; d <= daysTotal; d++) {
      const slice = activeUnitWords.slice((d - 1) * count, d * count);
      if (!slice.every(item => masteredVocabIds.includes(item.id))) {
        nextDay = d;
        break;
      }
    }
    setSelectedVocabDay(nextDay);
    setVocabIndex(0);
    await saveVocabProgress(masteredVocabIds, count, dailyVocabLog);
  };

  const handleToggleMastered = async (wordId) => {
    const alreadyMastered = masteredVocabIds.includes(wordId);
    const nextIds = alreadyMastered
      ? masteredVocabIds.filter(id => id !== wordId)
      : [...masteredVocabIds, wordId];

    const currentTodayIds = Array.isArray(dailyVocabLog[todayKey]) ? dailyVocabLog[todayKey] : [];
    const nextTodayIds = alreadyMastered
      ? currentTodayIds.filter(id => id !== wordId)
      : (currentTodayIds.includes(wordId) ? currentTodayIds : [...currentTodayIds, wordId]);
    const nextLog = { ...dailyVocabLog, [todayKey]: nextTodayIds };

    setMasteredVocabIds(nextIds);
    setDailyVocabLog(nextLog);
    await saveVocabProgress(nextIds, dailyVocabCount, nextLog);

    if (!alreadyMastered && currentDayWords.length > 0) {
      const dayAllDone = currentDayWords.every(w => nextIds.includes(w.id));
      if (dayAllDone) {
        showSuccess(`🎉 대단해요! Day ${safeVocabDay}의 단어 ${currentDayWords.length}개를 모두 외웠어요!`);
      }
    }
  };

  const handleJumpNextIncompleteDay = () => {
    if (activeUnitWords.length === 0) return;
    for (let d = 1; d <= totalVocabDays; d++) {
      const slice = activeUnitWords.slice((d - 1) * dailyVocabCount, d * dailyVocabCount);
      if (!slice.every(item => masteredVocabIds.includes(item.id))) {
        setSelectedVocabDay(d);
        setVocabIndex(0);
        setVocabSubMode('card');
        return;
      }
    }
    showSuccess(`🏆 와! '${activeUnitName}' ${activeUnitWords.length}개 단어와 숙어를 모두 완주했어요!`);
  };

  const handleResetVocabProgress = async () => {
    const unitIdSet = new Set(activeUnitWords.map(w => w.id));
    const nextIds = masteredVocabIds.filter(id => !unitIdSet.has(id));
    const currentTodayIds = Array.isArray(dailyVocabLog[todayKey]) ? dailyVocabLog[todayKey] : [];
    const nextLog = { ...dailyVocabLog, [todayKey]: currentTodayIds.filter(id => !unitIdSet.has(id)) };
    setMasteredVocabIds(nextIds);
    setDailyVocabLog(nextLog);
    setSelectedVocabDay(1);
    setVocabIndex(0);
    setShowConfirmResetVocab(false);
    await saveVocabProgress(nextIds, dailyVocabCount, nextLog);
    showSuccess(`'${activeUnitName}' 학습 기록이 초기화되었습니다. 처음부터 다시 도전해 봐요!`);
  };

  // --- 영단어·숙어 관리 CRUD & AI 사진 등록 ---
  const handleAddNewVocab = () => {
    const targetUnit = activeUnitName || DEFAULT_VOCAB_UNIT;
    setEditingVocabId('new');
    setVocabEditForm({
      unit: targetUnit,
      testDate: activeUnitTestDates[0] || getShortTodayDate(),
      word: '',
      meaning: '',
      engMeaning: '',
      isIdiom: false,
      sentence: '',
      pronunciation: '',
      korean: '',
      idiomTip: ''
    });
  };

  const handleEditVocab = (item) => {
    setEditingVocabId(item.id);
    setVocabEditForm({
      unit: item.unit || DEFAULT_VOCAB_UNIT,
      testDate: item.testDate || getShortTodayDate(),
      word: item.word || '',
      meaning: item.meaning || '',
      engMeaning: item.engMeaning || '',
      isIdiom: Boolean(item.isIdiom),
      sentence: item.sentence || '',
      pronunciation: item.pronunciation || '',
      korean: item.korean || '',
      idiomTip: item.idiomTip || ''
    });
  };

  const handleSaveVocabWord = async () => {
    if (!vocabEditForm.word.trim() || !vocabEditForm.meaning.trim()) {
      setErrorMessage('영어 단어(또는 숙어)와 한글 뜻을 입력해 주세요!');
      return;
    }
    const unitName = vocabEditForm.unit.trim() || activeUnitName || DEFAULT_VOCAB_UNIT;
    const payload = {
      unit: unitName,
      testDate: vocabEditForm.testDate.trim() || getShortTodayDate(),
      word: vocabEditForm.word.trim(),
      meaning: vocabEditForm.meaning.trim(),
      engMeaning: vocabEditForm.engMeaning.trim(),
      isIdiom: Boolean(vocabEditForm.isIdiom),
      sentence: vocabEditForm.sentence.trim(),
      pronunciation: vocabEditForm.pronunciation.trim(),
      korean: vocabEditForm.korean.trim(),
      idiomTip: vocabEditForm.idiomTip.trim()
    };

    try {
      if (editingVocabId === 'new') {
        const newId = Date.now();
        const docId = `w_${newId}`;
        const newItem = { id: newId, ...payload };
        if (user && db) {
          await ensureVocabSeededInDb();
          await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'vocab_words', docId), newItem);
        }
        const nextWords = [...vocabWords, { firestoreId: docId, ...newItem }];
        setVocabWords(nextWords);
        setEmptyVocabUnits(prev => prev.filter(u => u !== unitName));
        setSelectedVocabUnit(unitName);
        persistVocabWordsLocal(nextWords, true, unitName);
        showSuccess(`'${payload.word}' 단어가 '${unitName}'에 추가되었습니다!`);
      } else {
        const target = vocabWords.find(w => w.id === editingVocabId);
        if (target) {
          const docId = target.firestoreId || `w_${target.id}`;
          const updatedItem = { ...target, ...payload, firestoreId: docId };
          if (user && db) {
            await ensureVocabSeededInDb();
            await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'vocab_words', docId), { id: target.id, ...payload }, { merge: true });
          }
          const nextWords = vocabWords.map(w => (w.id === editingVocabId ? updatedItem : w));
          setVocabWords(nextWords);
          persistVocabWordsLocal(nextWords, true, unitName);
          showSuccess(`'${payload.word}' 단어가 수정되었습니다!`);
        }
      }
      setEditingVocabId(null);
    } catch (error) {
      console.error(error);
      setErrorMessage('단어 저장 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteVocabWord = async (item) => {
    try {
      const docId = item.firestoreId || `w_${item.id}`;
      if (user && db) {
        await ensureVocabSeededInDb();
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'vocab_words', docId));
      }
      const nextWords = vocabWords.filter(w => w.id !== item.id);
      setVocabWords(nextWords);
      persistVocabWordsLocal(nextWords, true);
      if (masteredVocabIds.includes(item.id)) {
        const nextMastered = masteredVocabIds.filter(id => id !== item.id);
        setMasteredVocabIds(nextMastered);
        await saveVocabProgress(nextMastered, dailyVocabCount, dailyVocabLog);
      }
      showSuccess(`'${item.word}' 단어가 삭제되었습니다.`);
    } catch (error) {
      console.error(error);
      setErrorMessage('단어 삭제 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteVocabUnit = async (unitToDelete) => {
    const toDelete = vocabWords.filter(w => (w.unit || DEFAULT_VOCAB_UNIT) === unitToDelete);
    setShowConfirmDeleteUnit(false);
    try {
      if (toDelete.length > 0 && user && db) {
        await ensureVocabSeededInDb();
        for (let i = 0; i < toDelete.length; i += 400) {
          const batch = writeBatch(db);
          toDelete.slice(i, i + 400).forEach(w => {
            batch.delete(doc(db, 'artifacts', appId, 'public', 'data', 'vocab_words', w.firestoreId || `w_${w.id}`));
          });
          await batch.commit();
        }
      }
      const delIds = new Set(toDelete.map(w => w.id));
      const nextWords = vocabWords.filter(w => !delIds.has(w.id));
      setVocabWords(nextWords);
      setEmptyVocabUnits(prev => prev.filter(u => u !== unitToDelete));
      persistVocabWordsLocal(nextWords, true);

      const nextMastered = masteredVocabIds.filter(id => !delIds.has(id));
      if (nextMastered.length !== masteredVocabIds.length) {
        setMasteredVocabIds(nextMastered);
        await saveVocabProgress(nextMastered, dailyVocabCount, dailyVocabLog);
      }
      setSelectedVocabDay(1);
      setVocabIndex(0);
      showSuccess(`'${unitToDelete}' 단어장이 삭제되었습니다.`);
    } catch (error) {
      console.error(error);
      setErrorMessage('단어장 삭제 중 오류가 발생했습니다.');
    }
  };

  const handleRestoreDefaultVocab = async () => {
    try {
      if (user && db) {
        const batch = writeBatch(db);
        DEFAULT_VOCAB_ITEMS.forEach(item => {
          batch.set(doc(db, 'artifacts', appId, 'public', 'data', 'vocab_words', `w_${item.id}`), item);
        });
        batch.set(doc(db, 'artifacts', appId, 'public', 'data', 'vocab_progress', 'main'), { vocabInitialized: true, updatedAt: Date.now() }, { merge: true });
        await batch.commit();
      }
      const otherWords = vocabWords.filter(w => (w.unit || DEFAULT_VOCAB_UNIT) !== DEFAULT_VOCAB_UNIT);
      const nextWords = [
        ...DEFAULT_VOCAB_ITEMS.map(item => ({ firestoreId: `w_${item.id}`, ...item })),
        ...otherWords
      ];
      vocabInitRef.current = true;
      setVocabInitialized(true);
      setVocabWords(nextWords);
      setSelectedVocabUnit(DEFAULT_VOCAB_UNIT);
      setSelectedVocabDay(1);
      persistVocabWordsLocal(nextWords, true, DEFAULT_VOCAB_UNIT);
      showSuccess('✨ 기본 단어장(TRAVEL BLAZER 1A · 60개)을 불러왔습니다!');
    } catch (error) {
      console.error(error);
      setErrorMessage('기본 단어장 복구 중 오류가 발생했습니다.');
    }
  };

  const handleVocabImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessingVocabImage(true);
    setErrorMessage('');
    const activeKey = geminiApiKey.trim();

    try {
      let parsed = [];
      let usedGemini = false;

      if (activeKey) {
        setOcrProgress({ status: 'Gemini AI가 단어·뜻·예문을 분석 중...', progress: 50 });
        parsed = await analyzeVocabWithGemini(file, activeKey);
        usedGemini = true;
      } else {
        setOcrProgress({ status: '단어장 분석 준비 중...', progress: 5 });
        const extractedText = await runLocalOcr(file, {
          lang: 'eng+kor',
          onProgress: setOcrProgress
        });
        parsed = parseVocabItemsFromText(extractedText);
      }

      if (!Array.isArray(parsed) || parsed.length === 0) {
        setErrorMessage('사진에서 영어 단어를 찾지 못했어요. 글자가 선명하게 보이도록 다시 찍거나 직접 추가해 주세요.');
        return;
      }

      const todayShort = getShortTodayDate();
      const testDateLabel = vocabUploadDate.trim() || todayShort;
      let targetUnit = '';
      if (vocabUploadTarget === 'current' && activeUnitName) {
        targetUnit = activeUnitName;
      } else if (vocabUploadUnitName.trim()) {
        targetUnit = vocabUploadUnitName.trim();
      } else {
        let idx = vocabUnits.length + 1;
        let candidate = `새 단어장 ${idx} (${todayShort})`;
        while (vocabUnits.includes(candidate)) {
          idx += 1;
          candidate = `새 단어장 ${idx} (${todayShort})`;
        }
        targetUnit = candidate;
      }

      const baseId = Date.now();
      const createdItems = parsed.map((row, idx) => ({
        id: baseId + idx,
        firestoreId: `w_${baseId + idx}`,
        unit: targetUnit,
        testDate: testDateLabel,
        word: String(row.word || '').trim(),
        meaning: String(row.meaning || '').trim(),
        engMeaning: String(row.engMeaning || '').trim(),
        isIdiom: Boolean(row.isIdiom),
        sentence: String(row.sentence || '').trim(),
        pronunciation: String(row.pronunciation || '').trim(),
        korean: String(row.korean || '').trim(),
        idiomTip: String(row.idiomTip || '').trim()
      })).filter(it => it.word);

      if (user && db) {
        await ensureVocabSeededInDb();
        for (let i = 0; i < createdItems.length; i += 400) {
          const batch = writeBatch(db);
          createdItems.slice(i, i + 400).forEach(it => {
            const { firestoreId, ...docData } = it;
            batch.set(doc(db, 'artifacts', appId, 'public', 'data', 'vocab_words', firestoreId), docData);
          });
          await batch.commit();
        }
      }

      const nextWords = [...vocabWords, ...createdItems];
      setVocabWords(nextWords);
      setEmptyVocabUnits(prev => prev.filter(u => u !== targetUnit));
      setSelectedVocabUnit(targetUnit);
      setSelectedVocabDay(1);
      setVocabUploadUnitName('');
      persistVocabWordsLocal(nextWords, true, targetUnit);
      showSuccess(`🎉 ${usedGemini ? 'Gemini AI' : '기기'} 분석 완료! '${targetUnit}'에 ${createdItems.length}개의 단어·숙어가 추가되었습니다!`);
    } catch (err) {
      console.error(err);
      setErrorMessage(String(err?.message || '단어장 사진 분석 중 오류가 발생했습니다. 글자가 선명하게 보이는 사진으로 다시 시도해 주세요.'));
    } finally {
      setIsProcessingVocabImage(false);
      setOcrProgress({ status: '', progress: 0 });
      if (vocabFileInputRef.current) vocabFileInputRef.current.value = '';
      if (vocabCameraInputRef.current) vocabCameraInputRef.current.value = '';
    }
  };

  // --- 영문법 헬퍼 & 저장 ---
  const updateGrammarUnits = (nextUnits, nextSelectedId = null) => {
    setGrammarUnits(nextUnits);
    saveGrammarLocal({ units: nextUnits });
    if (nextSelectedId !== null) setSelectedGrammarUnitId(nextSelectedId);
  };

  const toggleGrammarUnitCompleted = (unitId) => {
    const next = grammarCompletedIds.includes(unitId)
      ? grammarCompletedIds.filter(id => id !== unitId)
      : [...grammarCompletedIds, unitId];
    setGrammarCompletedIds(next);
    saveGrammarLocal({ completedIds: next });
  };

  const handleLoadChapter1Data = () => {
    const existingUnitTitles = new Set(grammarUnits.map(u => u.unit));
    const unitsToAdd = CHAPTER1_GRAMMAR_UNITS.filter(u => !existingUnitTitles.has(u.unit));
    const nextGrammar = unitsToAdd.length > 0 ? [...grammarUnits, ...unitsToAdd] : grammarUnits;
    updateGrammarUnits(nextGrammar, unitsToAdd[0]?.id || CHAPTER1_GRAMMAR_UNITS[0].id);

    const existingVocabKeys = new Set(
      vocabWords.map(w => `${w.unit}::${String(w.word || '').toLowerCase()}`)
    );
    const vocabToAdd = CHAPTER1_VOCAB_WORDS.filter(
      w => !existingVocabKeys.has(`${w.unit}::${String(w.word || '').toLowerCase()}`)
    );
    if (vocabToAdd.length > 0) {
      const nextVocab = [...vocabWords, ...vocabToAdd];
      setVocabWords(nextVocab);
      setEmptyVocabUnits(prev => prev.filter(u => u !== CHAPTER1_U1_NAME && u !== CHAPTER1_U2_NAME));
      setSelectedVocabUnit(CHAPTER1_U1_NAME);
      persistVocabWordsLocal(nextVocab, true, CHAPTER1_U1_NAME);
    }

    const existingReadingIds = new Set(sentences.map(s => s.id));
    const readingToAdd = CHAPTER1_READING_SENTENCES.filter(r => !existingReadingIds.has(r.id));
    if (readingToAdd.length > 0) {
      const nextReading = [...sentences, ...readingToAdd.map(r => ({ ...r }))];
      setSentences(nextReading);
      saveReadingLocal(nextReading);
      setSelectedPage(1);
    }

    showSuccess(
      `📚 UNIT 01·02 통합 복원 완료! (영문법 +${unitsToAdd.length}단원 · 단어 +${vocabToAdd.length}개 · 읽기 +${readingToAdd.length}문장)`
    );
  };

  const handleGrammarImageUpload = async (event) => {
    const fileList = Array.from(event.target.files || []);
    if (fileList.length === 0) return;

    setIsProcessingGrammarImage(true);
    setErrorMessage('');
    const activeKey = geminiApiKey.trim();

    try {
      let parsed = null;
      let usedGemini = false;

      if (activeKey) {
        setOcrProgress({
          status: grammarUploadAsAnswerPage
            ? `Gemini AI가 정답·해설 사진 ${fileList.length}장을 분석 중...`
            : `Gemini AI가 사진 ${fileList.length}장을 통합 분석 중 (문법·문제·단어·예문)...`,
          progress: 50
        });
        parsed = fileList.length > 1 || grammarSyncVocab || grammarSyncReading
          ? await analyzeUnifiedUnitWithGemini(fileList, activeKey, {
              asAnswerPage: grammarUploadAsAnswerPage
            })
          : await analyzeGrammarWithGemini(fileList[0], activeKey, {
              asAnswerPage: grammarUploadAsAnswerPage
            });
        usedGemini = true;
      } else {
        setOcrProgress({ status: '영문법 사진 분석 준비 중...', progress: 5 });
        const extractedText = await runLocalOcr(fileList[0], {
          lang: 'eng+kor',
          onProgress: setOcrProgress
        });

        if (!extractedText || extractedText.trim().length < 3) {
          setErrorMessage('사진에서 글자를 충분히 찾지 못했어요. 관리 상단의 Gemini API 키를 등록하면 훨씬 정확하게 분석됩니다!');
          return;
        }

        parsed = parseGrammarFromText(extractedText, {
          asAnswerPage: grammarUploadAsAnswerPage,
          fallbackUnitName: grammarUploadUnitName.trim()
        });
      }

      const extractedRules = Array.isArray(parsed?.rules) ? parsed.rules : [];
      const extractedQuestions = Array.isArray(parsed?.questions)
        ? parsed.questions.map((q, idx) => ({
            id: Date.now() + idx,
            question: String(q.question || '').trim(),
            options: Array.isArray(q.options) ? q.options.map(String).filter(Boolean) : [],
            answer: String(q.answer || '').trim(),
            explanation: String(q.explanation || '').trim()
          })).filter(q => q.question)
        : [];
      const extractedVocab = Array.isArray(parsed?.vocabWords)
        ? parsed.vocabWords.filter(v => v && String(v.word || '').trim())
        : [];
      const extractedReading = Array.isArray(parsed?.readingSentences)
        ? parsed.readingSentences.filter(r => r && String(r.english || '').trim())
        : [];
      const extractedAnswerNotes = String(parsed?.answerNotes || '').trim();

      if (extractedRules.length === 0 && extractedQuestions.length === 0 && !extractedAnswerNotes) {
        setErrorMessage('단원 제목은 읽었지만 규칙과 문제를 추출하지 못했습니다. 글자가 더 선명하게 보이도록 가까이 찍어 다시 시도해 주세요!');
        return;
      }

      const finalUnitTitle = grammarUploadTarget === 'current' && activeGrammarUnit
        ? activeGrammarUnit.unit
        : (grammarUploadUnitName.trim() || String(parsed?.unit || '').trim() || `Unit ${grammarUnits.length + 1}. 새 영문법`);

      if (grammarUploadTarget === 'current' && activeGrammarUnit) {
        const nextUnits = grammarUnits.map(u => {
          if (u.id !== activeGrammarUnit.id) return u;
          const mergedNotes = [u.answerNotes, extractedAnswerNotes].filter(Boolean).join('\n\n');
          return {
            ...u,
            rules: [...(u.rules || []), ...extractedRules],
            questions: [...(u.questions || []), ...extractedQuestions],
            answerNotes: mergedNotes
          };
        });
        updateGrammarUnits(nextUnits, activeGrammarUnit.id);
      } else {
        const newId = Date.now();
        const newUnit = {
          id: newId,
          unit: finalUnitTitle,
          topic: String(parsed?.topic || '핵심 문법 정리').trim(),
          summary: String(parsed?.summary || '').trim(),
          rules: extractedRules,
          questions: extractedQuestions,
          answerNotes: extractedAnswerNotes,
          createdAt: getTodayKey()
        };
        updateGrammarUnits([...grammarUnits, newUnit], newId);
        setGrammarUploadUnitName('');
      }

      let syncedVocabCount = 0;
      if (!grammarUploadAsAnswerPage && grammarSyncVocab && extractedVocab.length > 0) {
        const baseId = Date.now() + 5000;
        const todayShort = getShortTodayDate();
        const createdVocab = extractedVocab.map((row, idx) => ({
          id: baseId + idx,
          firestoreId: `w_${baseId + idx}`,
          unit: finalUnitTitle,
          testDate: todayShort,
          word: String(row.word || '').trim(),
          meaning: String(row.meaning || '').trim(),
          engMeaning: String(row.engMeaning || '').trim(),
          isIdiom: Boolean(row.isIdiom),
          sentence: String(row.sentence || '').trim(),
          pronunciation: String(row.pronunciation || '').trim(),
          korean: String(row.korean || '').trim(),
          idiomTip: String(row.idiomTip || '').trim()
        }));
        const nextWords = [...vocabWords, ...createdVocab];
        setVocabWords(nextWords);
        setEmptyVocabUnits(prev => prev.filter(u => u !== finalUnitTitle));
        persistVocabWordsLocal(nextWords, true, finalUnitTitle);
        syncedVocabCount = createdVocab.length;
      }

      let syncedReadingCount = 0;
      if (!grammarUploadAsAnswerPage && grammarSyncReading && extractedReading.length > 0) {
        const currentPages = [...new Set(sentences.map(s => Number(s.page) || 1))];
        const nextNewPage = currentPages.length > 0 ? Math.max(...currentPages) + 1 : 1;
        const baseId = Date.now() + 9000;
        const addedReading = extractedReading.map((row, idx) => ({
          id: baseId + idx,
          page: nextNewPage,
          english: String(row.english || '').trim(),
          pronunciation: String(row.pronunciation || '').trim(),
          korean: String(row.korean || '').trim()
        }));
        const nextReading = [...sentences, ...addedReading];
        setSentences(nextReading);
        saveReadingLocal(nextReading);
        syncedReadingCount = addedReading.length;
      }

      const extras = [
        syncedVocabCount > 0 ? `단어 +${syncedVocabCount}개` : '',
        syncedReadingCount > 0 ? `읽기 +${syncedReadingCount}문장` : ''
      ].filter(Boolean).join(' · ');

      showSuccess(
        grammarUploadAsAnswerPage
          ? `🔒 ${usedGemini ? 'Gemini AI' : '기기'} 분석 완료! 정답 내용이 '${finalUnitTitle}'의 비밀번호 보호 영역에 저장되었습니다!`
          : `✨ ${usedGemini ? 'Gemini AI' : '기기'} 통합 분석 완료! '${finalUnitTitle}' (문법 ${extractedRules.length}개 · 문제 ${extractedQuestions.length}개${extras ? ` · ${extras}` : ''})`
      );
    } catch (err) {
      console.error(err);
      setErrorMessage(String(err?.message || '영문법 사진 분석 중 오류가 발생했습니다. 글자가 선명하게 보이는 사진으로 다시 시도해 주세요.'));
    } finally {
      setIsProcessingGrammarImage(false);
      setOcrProgress({ status: '', progress: 0 });
      if (grammarFileInputRef.current) grammarFileInputRef.current.value = '';
      if (grammarCameraInputRef.current) grammarCameraInputRef.current.value = '';
    }
  };

  const handleSaveAndTestGeminiKey = async (e) => {
    e.preventDefault();
    const trimmed = geminiKeyInput.trim();
    if (!trimmed) {
      saveGeminiApiKey('');
      setGeminiApiKey('');
      showSuccess('저장된 Gemini API 키를 삭제했습니다. 이제 기기 내 OCR 모드로 동작합니다.');
      return;
    }
    setIsTestingGeminiKey(true);
    setErrorMessage('');
    try {
      await testGeminiApiKey(trimmed);
      saveGeminiApiKey(trimmed);
      setGeminiApiKey(trimmed);
      setGeminiKeyPanelOpen(false);
      showSuccess('✨ Gemini API 키가 정상 확인되어 이 기기에 저장되었습니다!');
    } catch (err) {
      console.error(err);
      setErrorMessage(String(err?.message || 'Gemini API 키 확인에 실패했습니다. 키를 다시 확인해 주세요.'));
    } finally {
      setIsTestingGeminiKey(false);
    }
  };

  const handleCreateOrUpdateGrammarUnit = (e) => {
    e.preventDefault();
    const title = grammarUnitForm.unit.trim();
    if (!title) {
      setErrorMessage('영문법 단원 제목을 입력해 주세요.');
      return;
    }
    if (editingGrammarUnitId) {
      const next = grammarUnits.map(u =>
        u.id === editingGrammarUnitId
          ? {
              ...u,
              unit: title,
              topic: grammarUnitForm.topic.trim(),
              summary: grammarUnitForm.summary.trim(),
              answerNotes: grammarUnitForm.answerNotes
            }
          : u
      );
      updateGrammarUnits(next, editingGrammarUnitId);
      setEditingGrammarUnitId(null);
      showSuccess(`'${title}' 단원 정보를 수정했습니다.`);
    } else {
      const newId = Date.now();
      const created = {
        id: newId,
        unit: title,
        topic: grammarUnitForm.topic.trim() || '핵심 문법 정리',
        summary: grammarUnitForm.summary.trim(),
        rules: [],
        questions: [],
        answerNotes: grammarUnitForm.answerNotes,
        createdAt: getTodayKey()
      };
      updateGrammarUnits([...grammarUnits, created], newId);
      showSuccess(`새 영문법 단원 '${title}'을 추가했습니다!`);
    }
    setGrammarUnitForm({ unit: '', topic: '', summary: '', answerNotes: '' });
  };

  const requestDeleteGrammarUnit = (unitId) => {
    const target = grammarUnits.find(u => u.id === unitId);
    if (!target) return;
    setDeleteConfirmModal({ type: 'grammar', id: unitId, label: target.unit });
  };

  const requestDeleteVocabUnit = (unitName) => {
    if (!unitName) return;
    setDeleteConfirmModal({ type: 'vocab', id: unitName, label: unitName });
  };

  const requestDeleteReadingPage = (pageNum) => {
    const sample = sentences.find(s => (Number(s.page) || 1) === pageNum);
    const label = sample?.unitName ? `${pageNum}p · ${sample.unitName}` : `읽기 ${pageNum}페이지`;
    setDeleteConfirmModal({ type: 'reading', id: pageNum, label });
  };

  const confirmDeleteAction = async () => {
    if (!deleteConfirmModal) return;
    const { type, id } = deleteConfirmModal;
    setDeleteConfirmModal(null);
    if (type === 'grammar') {
      const next = grammarUnits.filter(u => u.id !== id);
      updateGrammarUnits(next, next[0]?.id || null);
      showSuccess('영문법 단원을 삭제했습니다.');
    } else if (type === 'vocab') {
      await handleDeleteVocabUnit(id);
    } else if (type === 'reading') {
      await handleDeletePage(id);
    }
  };

  const handleDeleteGrammarUnit = (unitId) => {
    requestDeleteGrammarUnit(unitId);
  };

  const handleAddGrammarRule = (e) => {
    e.preventDefault();
    if (!activeGrammarUnit) return;
    if (!newGrammarRule.title.trim() || !newGrammarRule.rule.trim()) {
      setErrorMessage('규칙 제목과 설명을 입력해 주세요.');
      return;
    }
    const next = grammarUnits.map(u =>
      u.id === activeGrammarUnit.id
        ? { ...u, rules: [...(u.rules || []), { ...newGrammarRule }] }
        : u
    );
    updateGrammarUnits(next, activeGrammarUnit.id);
    setNewGrammarRule({ title: '', rule: '', example: '', pronunciation: '', korean: '', tip: '' });
    showSuccess('문법 규칙이 추가되었습니다.');
  };

  const handleDeleteGrammarRule = (ruleIdx) => {
    if (!activeGrammarUnit) return;
    const next = grammarUnits.map(u =>
      u.id === activeGrammarUnit.id
        ? { ...u, rules: (u.rules || []).filter((_, i) => i !== ruleIdx) }
        : u
    );
    updateGrammarUnits(next, activeGrammarUnit.id);
  };

  const handleAddGrammarQuestion = (e) => {
    e.preventDefault();
    if (!activeGrammarUnit) return;
    if (!newGrammarQuestion.question.trim() || !newGrammarQuestion.answer.trim()) {
      setErrorMessage('문제와 정답을 입력해 주세요.');
      return;
    }
    const options = newGrammarQuestion.optionsText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const createdQ = {
      id: Date.now(),
      question: newGrammarQuestion.question.trim(),
      options,
      answer: newGrammarQuestion.answer.trim(),
      explanation: newGrammarQuestion.explanation.trim()
    };
    const next = grammarUnits.map(u =>
      u.id === activeGrammarUnit.id
        ? { ...u, questions: [...(u.questions || []), createdQ] }
        : u
    );
    updateGrammarUnits(next, activeGrammarUnit.id);
    setNewGrammarQuestion({ question: '', optionsText: '', answer: '', explanation: '' });
    showSuccess('연습문제가 추가되었습니다.');
  };

  const handleDeleteGrammarQuestion = (qId) => {
    if (!activeGrammarUnit) return;
    const next = grammarUnits.map(u =>
      u.id === activeGrammarUnit.id
        ? { ...u, questions: (u.questions || []).filter(q => q.id !== qId) }
        : u
    );
    updateGrammarUnits(next, activeGrammarUnit.id);
  };

  // --- 정답 페이지 비밀번호 잠금 핸들러 ---
  const resetLockModalFields = () => {
    setLockCurrentPw('');
    setLockNewPw('');
    setLockNewPwConfirm('');
    setLockAnswer('');
    setLockRecoveryInput('');
    setLockUnlockInput('');
    setLockError('');
    setEmergencyMathInput('');
    setEmergencyPhraseInput('');
  };

  const openLockModal = (modalMode, onSuccess = null) => {
    resetLockModalFields();
    if (modalMode === 'emergency') {
      setEmergencyMath({
        a: Math.floor(Math.random() * 12) + 12,
        b: Math.floor(Math.random() * 12) + 11
      });
    }
    if (modalMode === 'change' && answerLockConfig?.question) {
      setLockQuestion(answerLockConfig.question);
    }
    setPendingUnlockAction(() => onSuccess);
    setLockModalMode(modalMode);
  };

  const closeLockModal = () => {
    setLockModalMode(null);
    setPendingUnlockAction(null);
    resetLockModalFields();
  };

  const requireAnswerUnlock = (onSuccess) => {
    if (!answerLockConfig || answerUnlocked) {
      if (onSuccess) onSuccess();
      return;
    }
    openLockModal('unlock', onSuccess);
  };

  const handleUnlockSubmit = async (e) => {
    e.preventDefault();
    if (!answerLockConfig) return;
    const h = await hashSecret(lockUnlockInput);
    if (h !== answerLockConfig.passwordHash) {
      setLockError('비밀번호가 맞지 않아요. 다시 입력하거나 "비밀번호를 잊으셨나요?"를 눌러 주세요.');
      return;
    }
    setAnswerUnlocked(true);
    setWorksheetAnswersUnlocked(true);
    const cb = pendingUnlockAction;
    closeLockModal();
    if (cb) cb();
    showSuccess('🔓 정답 페이지 잠금이 해제되었습니다.');
  };

  const handleSetupSubmit = async (e) => {
    e.preventDefault();
    if (lockNewPw.trim().length < 4) {
      setLockError('비밀번호는 4자리 이상으로 설정해 주세요.');
      return;
    }
    if (lockNewPw !== lockNewPwConfirm) {
      setLockError('새 비밀번호와 확인 입력이 다릅니다.');
      return;
    }
    if (!lockAnswer.trim()) {
      setLockError('비밀번호 분실 시 사용할 보안 질문 답변을 입력해 주세요.');
      return;
    }
    const recoveryCode = generateRecoveryCode();
    const config = {
      passwordHash: await hashSecret(lockNewPw),
      question: lockQuestion.trim() || SECURITY_QUESTION_PRESETS[0],
      answerHash: await hashSecret(lockAnswer.trim().toLowerCase()),
      recoveryHash: await hashSecret(recoveryCode.replace('-', '').toUpperCase()),
      updatedAt: new Date().toISOString()
    };
    setAnswerLockConfig(config);
    saveAnswerLockLocal(config);
    setAnswerUnlocked(false);
    setWorksheetAnswersUnlocked(false);
    setGeneratedRecoveryCode(recoveryCode);
    setLockError('');
    setLockModalMode('show_code');
    showSuccess('🔒 정답 페이지 비밀번호가 설정되었습니다!');
  };

  const handleChangeSubmit = async (e) => {
    e.preventDefault();
    if (!answerLockConfig) return;
    const currentHash = await hashSecret(lockCurrentPw);
    if (currentHash !== answerLockConfig.passwordHash) {
      setLockError('현재(예전) 비밀번호가 맞지 않습니다.');
      return;
    }
    if (lockNewPw.trim().length < 4) {
      setLockError('새 비밀번호는 4자리 이상으로 입력해 주세요.');
      return;
    }
    if (lockNewPw !== lockNewPwConfirm) {
      setLockError('새 비밀번호와 확인 입력이 다릅니다.');
      return;
    }
    const recoveryCode = generateRecoveryCode();
    const nextConfig = {
      ...answerLockConfig,
      passwordHash: await hashSecret(lockNewPw),
      question: lockQuestion.trim() || answerLockConfig.question,
      answerHash: lockAnswer.trim()
        ? await hashSecret(lockAnswer.trim().toLowerCase())
        : answerLockConfig.answerHash,
      recoveryHash: await hashSecret(recoveryCode.replace('-', '').toUpperCase()),
      updatedAt: new Date().toISOString()
    };
    setAnswerLockConfig(nextConfig);
    saveAnswerLockLocal(nextConfig);
    setGeneratedRecoveryCode(recoveryCode);
    setLockError('');
    setLockModalMode('show_code');
    showSuccess('✅ 비밀번호가 변경되었습니다! 새 복구 코드를 메모해 주세요.');
  };

  const handleRecoverSubmit = async (e) => {
    e.preventDefault();
    if (!answerLockConfig) return;
    const inputAnswer = lockAnswer.trim().toLowerCase();
    const inputCode = lockRecoveryInput.trim().replace(/-/g, '').toUpperCase();
    const answerMatch = inputAnswer && (await hashSecret(inputAnswer)) === answerLockConfig.answerHash;
    const codeMatch = inputCode && (await hashSecret(inputCode)) === answerLockConfig.recoveryHash;

    if (!answerMatch && !codeMatch) {
      setLockError('보안 질문 답변 또는 복구 코드가 맞지 않습니다.');
      return;
    }
    if (lockNewPw.trim().length < 4) {
      setLockError('새 비밀번호는 4자리 이상으로 입력해 주세요.');
      return;
    }
    if (lockNewPw !== lockNewPwConfirm) {
      setLockError('새 비밀번호와 확인 입력이 다릅니다.');
      return;
    }
    const recoveryCode = generateRecoveryCode();
    const nextConfig = {
      ...answerLockConfig,
      passwordHash: await hashSecret(lockNewPw),
      recoveryHash: await hashSecret(recoveryCode.replace('-', '').toUpperCase()),
      updatedAt: new Date().toISOString()
    };
    setAnswerLockConfig(nextConfig);
    saveAnswerLockLocal(nextConfig);
    setGeneratedRecoveryCode(recoveryCode);
    setLockError('');
    setLockModalMode('show_code');
    showSuccess('🔑 비밀번호가 성공적으로 재설정되었습니다!');
  };

  const handleEmergencyResetSubmit = (e) => {
    e.preventDefault();
    if (Number(emergencyMathInput) !== emergencyMath.a + emergencyMath.b) {
      setLockError('보호자 확인 계산 답이 맞지 않습니다.');
      return;
    }
    if (emergencyPhraseInput.trim() !== '정답잠금초기화') {
      setLockError('확인 문구 "정답잠금초기화"를 정확히 입력해 주세요.');
      return;
    }
    setAnswerLockConfig(null);
    saveAnswerLockLocal(null);
    setAnswerUnlocked(false);
    setWorksheetAnswersUnlocked(false);
    closeLockModal();
    showSuccess('정답 비밀번호가 초기화되었습니다. 새로 설정할 수 있습니다.');
  };

  // --- 로딩 화면 ---
  const currentSentence = filteredSentences[currentIndex];

  if (isLoading && sentences.length === 0) {
    return (
      <div className="min-h-screen bg-green-50 flex flex-col items-center justify-center font-sans p-4">
        <Loader className="animate-spin text-green-500 mb-4" size={56} />
        <p className="text-lg font-bold text-green-700">데이터를 안전하게 불러오고 있습니다...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50 p-3 sm:p-5 font-sans text-gray-800 print:bg-white print:p-0">
      <style>{`
        @media print {
          .print-hidden { display: none !important; }
          .print-only { display: block !important; }
          .print-break-avoid { break-inside: avoid; page-break-inside: avoid; }
          .print-page-break { break-before: page; page-break-before: always; }
          body { background: #fff !important; }
        }
        @media screen {
          .print-only { display: none !important; }
        }
      `}</style>

      <div className="max-w-3xl mx-auto print:max-w-none">
        {/* 헤더 */}
        <header className="flex flex-col sm:flex-row justify-between items-center mb-5 pt-2 gap-3 print-hidden">
          <div className="text-center sm:text-left">
            <button
              type="button"
              onClick={() => {
                setMode('home');
                setHomeGreeting((prev) => pickNextGreeting(prev));
                setErrorMessage('');
                setShowList(false);
              }}
              className="text-2xl sm:text-3xl font-extrabold text-green-700 hover:text-green-600 mb-1 flex items-center justify-center sm:justify-start gap-2 cursor-pointer transition-transform active:scale-95 mx-auto sm:mx-0"
              title="첫 화면으로 이동"
            >
              Kiddo English 🐵🦥
            </button>
            <p className="text-gray-600 text-xs sm:text-sm truncate">
              {mode === 'home'
                ? '오늘 공부할 메뉴를 선택해 보세요!'
                : mode === 'learning'
                ? '페이지를 골라 소리 내어 읽어 보세요!'
                : mode === 'vocab'
                ? '매일 조금씩 단어와 숙어를 외워보세요!'
                : mode === 'grammar'
                ? '핵심 개념을 익히고 문제를 풀어 보세요!'
                : mode === 'worksheet'
                ? '연습지·시험지 PDF와 온라인 시험!'
                : manageTab === 'reading'
                ? '읽기 책 사진을 등록하고 관리하세요!'
                : manageTab === 'grammar'
                ? '영문법 사진 등록 및 비밀번호 관리!'
                : '단어장 사진을 찍어 관리하세요!'}
            </p>
          </div>

          <div className="flex flex-wrap justify-center bg-white rounded-full p-1 shadow-sm border border-green-200 shrink-0 gap-0.5">
            <button
              onClick={() => setMode('learning')}
              className={`flex items-center gap-1 px-2.5 sm:px-3.5 py-2 rounded-full font-bold text-xs sm:text-sm transition-colors ${mode === 'learning' ? 'bg-green-500 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <BookOpen size={15} /> 읽기 연습
            </button>
            <button
              onClick={() => setMode('vocab')}
              className={`flex items-center gap-1 px-2.5 sm:px-3.5 py-2 rounded-full font-bold text-xs sm:text-sm transition-colors ${mode === 'vocab' ? 'bg-amber-500 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <Sparkles size={15} /> 영단어·숙어
            </button>
            <button
              onClick={() => setMode('grammar')}
              className={`flex items-center gap-1 px-2.5 sm:px-3.5 py-2 rounded-full font-bold text-xs sm:text-sm transition-colors ${mode === 'grammar' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <GraduationCap size={15} /> 영문법
            </button>
            <button
              onClick={() => setMode('worksheet')}
              className={`flex items-center gap-1 px-2.5 sm:px-3.5 py-2 rounded-full font-bold text-xs sm:text-sm transition-colors ${mode === 'worksheet' ? 'bg-blue-500 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <Printer size={15} /> 쓰기·시험
            </button>
            <button
              onClick={() => setMode('manage')}
              className={`flex items-center gap-1 px-2.5 sm:px-3.5 py-2 rounded-full font-bold text-xs sm:text-sm transition-colors ${mode === 'manage' ? 'bg-slate-800 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <Settings size={15} /> 관리
            </button>
          </div>
        </header>

        {/* 알림 메시지 */}
        {errorMessage && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative mb-4 flex justify-between items-center shadow-sm text-sm print-hidden">
            <span>{errorMessage}</span>
            <button onClick={() => setErrorMessage('')} className="text-red-700 font-bold px-2">&times;</button>
          </div>
        )}
        {successMessage && (
          <div className="bg-blue-100 border border-blue-400 text-blue-800 px-4 py-3 rounded-lg relative mb-4 flex justify-between items-center shadow-sm font-bold text-sm print-hidden">
            <span>{successMessage}</span>
            <button onClick={() => setSuccessMessage('')} className="text-blue-800 font-bold px-2">&times;</button>
          </div>
        )}

        {/* 읽기 페이지/단원 드롭다운 메뉴 (읽기 연습 / 읽기 연습 관리 전용) */}
        {(mode === 'learning' || (mode === 'manage' && manageTab === 'reading')) && displayedReadingPages.length > 0 && (
          <div className={`flex flex-wrap gap-2 mb-5 items-center bg-white p-2.5 rounded-xl border border-green-200 shadow-sm print-hidden ${isUpdatingOrder ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="flex items-center gap-1.5 text-green-700 font-extrabold text-xs sm:text-sm shrink-0">
              <Layers size={15} /> 단원:
            </div>
            <select
              value={selectedPage}
              onChange={(e) => {
                setSelectedPage(Number(e.target.value));
                setCurrentIndex(0);
              }}
              className="flex-1 min-w-0 bg-green-50 border border-green-300 rounded-lg px-2.5 py-2 text-xs sm:text-sm font-extrabold text-green-900 outline-none focus:ring-2 focus:ring-green-400"
            >
              {displayedReadingPages.map(page => {
                const sample = sentences.find(s => (Number(s.page) || 1) === page);
                const count = sentences.filter(s => (Number(s.page) || 1) === page).length;
                const unitLabel = sample?.unitName ? sample.unitName : `읽기 ${page}페이지`;
                return (
                  <option key={page} value={page}>
                    {page}p · {unitLabel} ({count}문장)
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={() => requestDeleteReadingPage(selectedPage)}
              className="inline-flex items-center gap-1 px-2.5 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs font-extrabold shrink-0"
              title="선택한 읽기 단원 삭제"
            >
              <Trash2 size={14} /> 삭제
            </button>

            {mode === 'manage' && manageTab === 'reading' && (
              <button
                onClick={() => {
                  const nextP = Math.max(...availablePages, 0) + 1;
                  setDraftEmptyPage(nextP);
                  setSelectedPage(nextP);
                }}
                className="px-2.5 py-2 rounded-lg font-bold text-green-700 bg-green-50 border border-dashed border-green-400 hover:bg-green-100 transition-all flex items-center gap-1 text-xs shrink-0"
                title="빈 페이지 추가"
              >
                <Plus size={14} /> 추가
              </button>
            )}

            {isUpdatingOrder && <Loader className="animate-spin text-blue-500 ml-2" size={16} />}
          </div>
        )}

        {/* --- 1. 읽기 연습 모드 --- */}
        {/* --- 0. 홈 첫 화면 --- */}
        {mode === 'home' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">{homeGreeting}</h2>
                <p className="text-green-50 text-sm mt-1">
                  읽기 · 영단어 · 영문법 · 시험지까지 한 번에 공부할 수 있어요.
                </p>
              </div>
              <div className="bg-white/20 backdrop-blur-sm rounded-xl px-4 py-2.5 text-center shrink-0">
                <p className="text-[11px] font-bold text-green-100">오늘의 학습</p>
                <p className="text-sm font-extrabold">{getTodayKey()}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => setMode('learning')}
                className="text-left bg-white hover:bg-green-50 border-2 border-green-200 hover:border-green-400 rounded-2xl p-5 shadow-sm transition-all active:scale-[0.98] flex items-start gap-4"
              >
                <div className="bg-green-500 text-white p-3 rounded-2xl shadow shrink-0">
                  <BookOpen size={26} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-extrabold text-green-800">읽기 연습</h3>
                  <p className="text-xs text-gray-600 mt-1">문장 따라 읽고 원어민 발음을 들어보세요.</p>
                  <p className="text-[11px] font-bold text-green-700 mt-2">
                    등록된 페이지 {availablePages.length}p · 총 {sentences.length}문장
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('vocab')}
                className="text-left bg-white hover:bg-amber-50 border-2 border-amber-200 hover:border-amber-400 rounded-2xl p-5 shadow-sm transition-all active:scale-[0.98] flex items-start gap-4"
              >
                <div className="bg-amber-500 text-white p-3 rounded-2xl shadow shrink-0">
                  <Sparkles size={26} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-extrabold text-amber-800">영단어 · 숙어</h3>
                  <p className="text-xs text-gray-600 mt-1">매일 조금씩 단어와 숙어, 예문을 외워보세요.</p>
                  <p className="text-[11px] font-bold text-amber-700 mt-2">
                    단어장 {vocabUnits.length}세트 · 총 {vocabWords.length}개
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('grammar')}
                className="text-left bg-white hover:bg-indigo-50 border-2 border-indigo-200 hover:border-indigo-400 rounded-2xl p-5 shadow-sm transition-all active:scale-[0.98] flex items-start gap-4"
              >
                <div className="bg-indigo-600 text-white p-3 rounded-2xl shadow shrink-0">
                  <GraduationCap size={26} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-extrabold text-indigo-900">영문법</h3>
                  <p className="text-xs text-gray-600 mt-1">핵심 개념 정리, 문제 풀기, 비밀번호 정답지까지!</p>
                  <p className="text-[11px] font-bold text-indigo-700 mt-2 flex items-center gap-1.5">
                    <span>단원 {grammarUnits.length}개 · 완료 {grammarCompletedIds.length}개</span>
                    {answerLockConfig && <Lock size={12} />}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('worksheet')}
                className="text-left bg-white hover:bg-blue-50 border-2 border-blue-200 hover:border-blue-400 rounded-2xl p-5 shadow-sm transition-all active:scale-[0.98] flex items-start gap-4"
              >
                <div className="bg-blue-500 text-white p-3 rounded-2xl shadow shrink-0">
                  <Printer size={26} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-extrabold text-blue-900">쓰기 · 시험</h3>
                  <p className="text-xs text-gray-600 mt-1">쓰기 연습지·휴대용 미니북·시험지 PDF와 온라인 시험!</p>
                  <p className="text-[11px] font-bold text-blue-700 mt-2">
                    PDF 저장 · 인쇄 · 채점 지원
                  </p>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMode('manage')}
              className="w-full bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-slate-400 rounded-2xl p-4 shadow-sm transition-all flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="bg-slate-800 text-white p-2.5 rounded-xl shrink-0">
                  <Settings size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">책 사진 등록 · 관리 · 비밀번호 설정</h3>
                  <p className="text-xs text-gray-500">카메라/갤러리로 읽기·단어·영문법 추가 및 정답 잠금 관리</p>
                </div>
              </div>
              <ArrowRight className="text-slate-400 shrink-0" size={20} />
            </button>
          </div>
        )}

        {mode === 'learning' && (
          <>
            {filteredSentences.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-10 text-center border-4 border-green-200">
                <p className="text-lg sm:text-xl text-gray-600 font-bold mb-6">
                  {sentences.length === 0 ? '앱에 등록된 읽기 문장이 아직 없습니다.' : `${selectedPage}페이지에 문장이 없습니다.`}
                </p>
                <div className="flex flex-col gap-3 max-w-sm mx-auto">
                  <button
                    onClick={() => handleOpenManage('reading')}
                    className="bg-green-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-green-600 shadow-md"
                  >
                    읽기 연습 관리에서 사진 추가하기
                  </button>
                  <button
                    onClick={() => setMode('vocab')}
                    className="bg-amber-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-amber-600 shadow-md"
                  >
                    영단어·숙어 공부하러 가기
                  </button>
                  {sentences.length === 0 && (
                    <button
                      onClick={handleLoadExamples}
                      className="bg-blue-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-600 shadow-md flex items-center justify-center gap-2 mt-1"
                    >
                      <RefreshCw size={18} /> 기본 읽기 예제(1,2페이지) 불러오기
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 mb-6 text-center border-4 border-green-200 relative">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <button
                    onClick={() => handleOpenManage('reading')}
                    className="inline-flex items-center gap-1 bg-green-50 hover:bg-green-100 text-green-700 text-[11px] font-bold px-2.5 py-1 rounded-full border border-green-200 transition-colors"
                  >
                    <Camera size={12} /> 읽기 사진 추가·관리
                  </button>
                  <div className="flex items-center gap-1.5">
                    {currentSentence && speakingBestScores[currentSentence.id] != null && (
                      <span className="bg-amber-100 text-amber-800 text-xs font-extrabold px-2.5 py-1 rounded-full border border-amber-300">
                        🏆 최고 {speakingBestScores[currentSentence.id]}점
                      </span>
                    )}
                    <span className="bg-yellow-100 text-yellow-800 text-xs sm:text-sm font-bold px-3 py-1 rounded-full border border-yellow-200">
                      {currentIndex + 1} / {filteredSentences.length}
                    </span>
                  </div>
                </div>

                {currentSentence && (
                  <div className="py-5 sm:py-7">
                    <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-900 mb-6 leading-tight min-h-[72px] flex items-center justify-center break-words">
                      {currentSentence.english}
                    </h2>
                    <div className="flex flex-wrap items-center justify-center gap-3 mb-5">
                      <button
                        type="button"
                        onClick={() => speak(currentSentence.english)}
                        className="bg-blue-500 hover:bg-blue-600 text-white rounded-full px-5 py-3 shadow-lg transition-transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                      >
                        <Volume2 size={24} />
                        <span className="text-base sm:text-lg font-bold">들어보기</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSpeaking(currentSentence.english)}
                        className={`rounded-full px-5 py-3 shadow-lg transition-transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 text-white ${
                          isListening
                            ? 'bg-rose-500 hover:bg-rose-600 animate-pulse'
                            : 'bg-emerald-500 hover:bg-emerald-600'
                        }`}
                      >
                        {isListening ? <MicOff size={24} /> : <Mic size={24} />}
                        <span className="text-base sm:text-lg font-bold">
                          {isListening ? '듣는 중...' : '말하기'}
                        </span>
                      </button>
                    </div>

                    {/* 말하기 음성 인식 피드백 */}
                    {(isListening || spokenText || speakingResult || speechError) && (
                      <div className={`max-w-lg mx-auto mb-5 p-3.5 rounded-2xl border-2 text-center space-y-2 ${
                        speechError
                          ? 'bg-red-50 border-red-200 text-red-700'
                          : speakingResult
                          ? speakingResult.score >= 85
                            ? 'bg-emerald-50 border-emerald-300'
                            : speakingResult.score >= 60
                            ? 'bg-amber-50 border-amber-300'
                            : 'bg-rose-50 border-rose-300'
                          : 'bg-indigo-50 border-indigo-200'
                      }`}>
                        {speechError && (
                          <p className="text-xs sm:text-sm font-bold">{speechError}</p>
                        )}
                        {!speechError && isListening && (
                          <p className="text-xs sm:text-sm font-bold text-indigo-700">
                            🎤 듣고 있어요! 영어 문장을 소리 내어 읽어 보세요!
                          </p>
                        )}
                        {!speechError && !isListening && !speakingResult && (
                          <p className="text-xs sm:text-sm font-bold text-indigo-700">
                            채점 중...
                          </p>
                        )}
                        {!speechError && speakingResult && (() => {
                          const g = getSpeakingGrade(speakingResult.score);
                          return (
                            <>
                              <div className="flex flex-col items-center gap-1.5 py-1">
                                <div className="text-xl tracking-widest">
                                  {'⭐'.repeat(g.stars)}{'☆'.repeat(5 - g.stars)}
                                </div>
                                <div className="flex items-center gap-2.5">
                                  <span className={`px-3 py-1 rounded-full text-sm sm:text-base font-black ${g.badge}`}>
                                    {g.engPraise}
                                  </span>
                                  <span className={`text-2xl font-black ${g.color}`}>
                                    {speakingResult.score}점
                                  </span>
                                </div>
                                <p className={`text-xs sm:text-sm font-extrabold ${g.color}`}>
                                  {g.label}
                                </p>
                              </div>
                              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                                {speakingResult.words.map((w, idx) => (
                                  <span
                                    key={idx}
                                    className={`px-2 py-0.5 rounded-lg text-xs sm:text-sm font-bold ${
                                      w.ok
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-rose-100 text-rose-700 underline decoration-wavy'
                                    }`}
                                  >
                                    {w.text}
                                  </span>
                                ))}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}
                    <p className="text-lg sm:text-2xl text-blue-600 mb-2 font-medium">
                      {currentSentence.pronunciation}
                    </p>
                    <p className="text-base sm:text-xl text-gray-600 font-medium">
                      {currentSentence.korean}
                    </p>
                  </div>
                )}

                <div className="flex justify-between items-center mt-3 pt-4 border-t border-gray-100">
                  <button
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                    className={`flex items-center gap-1 px-4 sm:px-6 py-3 rounded-xl font-bold transition-colors ${currentIndex === 0 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-green-100 text-green-700 hover:bg-green-200 shadow-sm'}`}
                  >
                    <ChevronLeft size={22} /> 이전
                  </button>
                  <button
                    onClick={handleNext}
                    disabled={currentIndex === filteredSentences.length - 1}
                    className={`flex items-center gap-1 px-4 sm:px-6 py-3 rounded-xl font-bold transition-colors ${currentIndex === filteredSentences.length - 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-green-100 text-green-700 hover:bg-green-200 shadow-sm'}`}
                  >
                    다음 <ChevronRight size={22} />
                  </button>
                </div>
              </div>
            )}

            {filteredSentences.length > 0 && (
              <div className="bg-white rounded-xl shadow-md p-4 sm:p-5 border border-gray-200">
                <button
                  onClick={() => setShowList(!showList)}
                  className="flex items-center justify-between w-full text-left font-bold text-base sm:text-xl text-gray-800"
                >
                  <span className="flex items-center gap-2">
                    <List className="text-green-600" /> {selectedPage}페이지 전체 문장 보기
                  </span>
                  <span className="text-green-600 text-xs sm:text-sm bg-green-50 px-3 py-1 rounded-full border border-green-100">
                    {showList ? '접기' : '펼치기'}
                  </span>
                </button>
                {showList && (
                  <div className="mt-4 space-y-2 max-h-96 overflow-y-auto pr-1">
                    {filteredSentences.map((item, index) => (
                      <div
                        key={item.id}
                        onClick={() => setCurrentIndex(index)}
                        className={`p-3 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between border ${currentIndex === index ? 'border-yellow-400 bg-yellow-50 shadow-sm' : 'border-gray-200 hover:bg-gray-50'} cursor-pointer transition-colors gap-2`}
                      >
                        <div className="flex-1">
                          <p className="font-bold text-sm sm:text-base text-gray-800">
                            <span className="text-yellow-600 mr-2">{index + 1}.</span>{item.english}
                          </p>
                          <p className="text-xs sm:text-sm text-gray-500 mt-0.5 ml-5">{item.korean}</p>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); speak(item.english); setCurrentIndex(index); }}
                          className="self-end sm:self-auto p-2.5 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition-colors shrink-0"
                        >
                          <Volume2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* --- 2. 영단어·숙어 매일 학습 모드 --- */}
        {mode === 'vocab' && (
          <div className="space-y-5">
            {/* 단어장 세트 선택 바 */}
            <div className="bg-amber-50/70 p-2.5 rounded-xl border border-amber-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <span className="text-xs font-extrabold text-amber-800 px-1 flex items-center gap-1 shrink-0">
                  <Layers size={13} /> 단어장:
                </span>
                {vocabUnits.length === 0 ? (
                  <span className="text-xs font-bold text-gray-500 px-1">등록된 단어장 없음</span>
                ) : (
                  <>
                    <select
                      value={activeUnitName || ''}
                      onChange={(e) => handleSelectVocabUnit(e.target.value)}
                      className="flex-1 min-w-0 bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-bold text-gray-800 focus:ring-2 focus:ring-amber-400 outline-none"
                    >
                      {vocabUnits.map(unitName => {
                        const count = vocabWords.filter(w => (w.unit || DEFAULT_VOCAB_UNIT) === unitName).length;
                        return (
                          <option key={unitName} value={unitName}>
                            {unitName} ({count}개)
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      onClick={() => requestDeleteVocabUnit(activeUnitName)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs font-bold shrink-0"
                      title="선택한 단어장(단원) 삭제"
                    >
                      <Trash2 size={13} /> 삭제
                    </button>
                  </>
                )}
              </div>
              <button
                onClick={() => handleOpenManage('vocab')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-xs font-bold shadow-sm transition-colors shrink-0"
              >
                <Camera size={13} /> 사진 추가·관리
              </button>
            </div>

            {activeUnitWords.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-lg p-10 text-center border-4 border-amber-200 space-y-4">
                <p className="text-lg font-extrabold text-gray-700">
                  {vocabUnits.length === 0
                    ? '등록된 영단어·숙어 단어장이 없습니다.'
                    : `'${activeUnitName}' 단어장에 아직 단어가 없습니다.`}
                </p>
                <p className="text-sm text-gray-500">
                  단어장 시험지 사진을 올리면 AI가 단어·뜻·예문·발음을 자동으로 정리해 줍니다!
                </p>
                <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
                  <button
                    onClick={() => handleOpenManage('vocab')}
                    className="bg-amber-500 hover:bg-amber-600 text-white px-5 py-3 rounded-xl font-bold shadow-md inline-flex items-center justify-center gap-1.5 text-sm"
                  >
                    <Camera size={17} /> 영단어·숙어 관리에서 사진 추가
                  </button>
                  {!vocabUnits.includes(DEFAULT_VOCAB_UNIT) && (
                    <button
                      onClick={handleRestoreDefaultVocab}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-3 rounded-xl font-bold shadow-md inline-flex items-center justify-center gap-1.5 text-sm"
                    >
                      <RefreshCw size={17} /> 기본 단어장(60개) 불러오기
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* 전체 진도 + 하루 목표 개수 선택 카드 */}
                <div className="bg-white rounded-2xl shadow-md p-4 sm:p-5 border-2 border-amber-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="bg-amber-100 text-amber-700 p-2 rounded-xl">
                        <Award size={20} />
                      </div>
                      <div>
                        <h2 className="font-extrabold text-gray-800 text-sm sm:text-base">{activeUnitName}</h2>
                        <p className="text-xs text-gray-500">
                          이 단어장 <strong className="text-amber-600">{unitMasteredCount} / {activeUnitWords.length}개</strong> 완료
                          <span className="mx-1.5">·</span>
                          오늘 <strong className="text-green-600">{todayDoneIds.length}개</strong> 체크!
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 bg-amber-50 p-1 rounded-xl border border-amber-200 self-start sm:self-auto">
                      <span className="text-[11px] font-bold text-amber-800 px-1.5">하루 목표</span>
                      {[1, 2, 3, 4, 5].map(num => (
                        <button
                          key={num}
                          onClick={() => handleChangeDailyCount(num)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all ${
                            dailyVocabCount === num
                              ? 'bg-amber-500 text-white shadow-sm'
                              : 'text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          {num}개
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden border border-gray-200 mb-3">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-green-500 transition-all duration-300"
                      style={{ width: `${Math.round((unitMasteredCount / Math.max(1, activeUnitWords.length)) * 100)}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={handleJumpNextIncompleteDay}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold"
                      >
                        <ArrowRight size={13} /> 안 외운 Day로
                      </button>
                      <button
                        onClick={() => handleOpenWorksheetForDay('writing')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold"
                      >
                        <FileText size={13} /> 쓰기지 PDF
                      </button>
                      <button
                        onClick={() => handleOpenWorksheetForDay('online')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold"
                      >
                        <ClipboardCheck size={13} /> 이 Day 시험 보기
                      </button>
                      <button
                        onClick={() => handleOpenWorksheetForDay('pocket')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold"
                      >
                        <Scissors size={13} /> 휴대용 PDF
                      </button>
                    </div>

                    {!showConfirmResetVocab ? (
                      <button
                        onClick={() => setShowConfirmResetVocab(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-gray-400 hover:text-red-500 transition-colors font-medium"
                      >
                        <RotateCcw size={13} /> 이 단어장 초기화
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 bg-red-50 border border-red-200 px-2 py-1 rounded-lg">
                        <span className="text-red-600 font-bold">이 단어장 체크를 지울까요?</span>
                        <button onClick={handleResetVocabProgress} className="bg-red-500 text-white px-2 py-0.5 rounded font-bold hover:bg-red-600">네</button>
                        <button onClick={() => setShowConfirmResetVocab(false)} className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded font-bold hover:bg-gray-300">취소</button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Day 선택 버튼들 */}
                <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="text-xs font-bold text-gray-500 flex items-center gap-1">
                      <Calendar size={13} /> 날짜별 선택 (총 {totalVocabDays}일 완성 · 하루 {dailyVocabCount}개)
                    </span>
                    <span className="text-xs font-bold text-amber-700">
                      Day {safeVocabDay}: {dayMasteredCount}/{currentDayWords.length}
                      {isCurrentDayComplete && ' 🎉'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from({ length: totalVocabDays }, (_, idx) => {
                      const dayNum = idx + 1;
                      const slice = activeUnitWords.slice(idx * dailyVocabCount, dayNum * dailyVocabCount);
                      const doneCount = slice.filter(w => masteredVocabIds.includes(w.id)).length;
                      const allDone = doneCount === slice.length && slice.length > 0;
                      const isSelected = safeVocabDay === dayNum;
                      return (
                        <button
                          key={dayNum}
                          onClick={() => setSelectedVocabDay(dayNum)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1 ${
                            isSelected
                              ? 'bg-amber-500 text-white border-amber-600 shadow-sm scale-105'
                              : allDone
                              ? 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200'
                              : 'bg-white text-gray-600 border-gray-200 hover:bg-amber-50'
                          }`}
                        >
                          {allDone && <Check size={11} />}
                          D{dayNum}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 학습 서브모드 탭 */}
                <div className="grid grid-cols-3 bg-white p-1 rounded-xl border border-amber-200 shadow-sm gap-1">
                  {[
                    { key: 'card', label: '카드 학습' },
                    { key: 'list', label: '한눈에 보기' },
                    { key: 'quiz', label: '빈칸 퀴즈' }
                  ].map(tab => (
                    <button
                      key={tab.key}
                      onClick={() => setVocabSubMode(tab.key)}
                      className={`py-2 rounded-lg text-xs sm:text-sm font-extrabold transition-colors ${
                        vocabSubMode === tab.key
                          ? 'bg-amber-500 text-white shadow-sm'
                          : 'text-gray-600 hover:bg-amber-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* 2-A. 카드 학습 */}
                {vocabSubMode === 'card' && currentVocab && (
                  <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-7 border-4 border-amber-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-amber-100 text-amber-800 text-xs font-extrabold px-2.5 py-1 rounded-full">
                          Day {safeVocabDay}
                        </span>
                        {currentVocab.testDate && (
                          <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2.5 py-1 rounded-full">
                            {currentVocab.testDate} 시험
                          </span>
                        )}
                        {currentVocab.isIdiom && (
                          <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-full">
                            핵심 숙어
                          </span>
                        )}
                      </div>
                      <span className="bg-yellow-100 text-yellow-800 text-xs sm:text-sm font-bold px-3 py-1 rounded-full border border-yellow-200">
                        {vocabIndex + 1} / {currentDayWords.length}
                      </span>
                    </div>

                    {/* 단어 본문 */}
                    <div className="text-center py-4">
                      <h2 className="text-4xl sm:text-5xl font-extrabold text-gray-900 mb-3 break-words">
                        {currentVocab.word}
                      </h2>
                      <div className="flex justify-center items-center gap-2 mb-4">
                        <button
                          onClick={() => speak(currentVocab.word, 0.9)}
                          className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-full font-bold text-sm flex items-center gap-1.5 shadow-md active:scale-95 transition-transform"
                        >
                          <Volume2 size={18} /> 단어 듣기
                        </button>
                        <button
                          onClick={() => setHideVocabMeaning(prev => !prev)}
                          className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3.5 py-2 rounded-full font-bold text-xs sm:text-sm flex items-center gap-1"
                        >
                          {hideVocabMeaning ? <><Eye size={15} /> 뜻 보기</> : <><EyeOff size={15} /> 뜻 가리기</>}
                        </button>
                      </div>

                      {!hideVocabMeaning ? (
                        <>
                          <p className="text-2xl sm:text-3xl font-extrabold text-blue-700 mb-1">
                            {currentVocab.meaning}
                          </p>
                          {currentVocab.engMeaning && (
                            <p className="text-xs sm:text-sm text-gray-500 font-medium">
                              ({currentVocab.engMeaning})
                            </p>
                          )}
                        </>
                      ) : (
                        <div className="py-2.5 text-sm font-bold text-gray-400">
                          스스로 뜻을 먼저 말해 본 뒤 [뜻 보기]를 눌러 보세요!
                        </div>
                      )}
                    </div>

                    {/* 예문 영역 */}
                    {currentVocab.sentence ? (
                      <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-4 sm:p-5 text-center mb-4">
                        <p className="text-xs font-bold text-green-700 mb-2">예문으로 함께 외워요</p>
                        <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-relaxed mb-4 break-words">
                          {renderHighlightedSentence(currentVocab.sentence, currentVocab.word)}
                        </h3>
                        <div className="flex flex-wrap justify-center gap-2 mb-4">
                          <button
                            onClick={() => speak(currentVocab.sentence, 0.95)}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2.5 rounded-full font-bold text-sm flex items-center gap-1.5 shadow-md active:scale-95 transition-transform"
                          >
                            <Volume2 size={20} /> 문장 듣기
                          </button>
                          <button
                            onClick={() => speak(currentVocab.sentence, 0.72)}
                            className="bg-white hover:bg-blue-50 text-blue-600 border border-blue-200 px-3.5 py-2.5 rounded-full font-bold text-xs sm:text-sm flex items-center gap-1 active:scale-95 transition-transform"
                          >
                            천천히 듣기
                          </button>
                        </div>

                        {!hideVocabMeaning ? (
                          <>
                            <p className="text-base sm:text-lg text-blue-600 font-medium mb-1">
                              {currentVocab.pronunciation}
                            </p>
                            <p className="text-base sm:text-lg text-gray-700 font-bold">
                              {currentVocab.korean}
                            </p>
                          </>
                        ) : (
                          <div className="py-2 text-sm font-bold text-gray-400">
                            발음과 해석이 가려져 있어요
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-gray-50 border border-dashed border-gray-300 rounded-2xl p-4 text-center mb-4 text-xs text-gray-500 font-bold">
                        등록된 예문이 아직 없어요. 영단어·숙어 관리에서 수정하여 예문을 넣어 보세요!
                      </div>
                    )}

                    {currentVocab.idiomTip && !hideVocabMeaning && (
                      <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-center text-xs sm:text-sm font-bold text-purple-800 mb-4">
                        💡 표현 팁: {currentVocab.idiomTip}
                      </div>
                    )}

                    {/* 외웠어요 체크 + 이전/다음 */}
                    <button
                      onClick={() => handleToggleMastered(currentVocab.id)}
                      className={`w-full py-3.5 rounded-xl font-extrabold text-base flex items-center justify-center gap-2 transition-all shadow-sm mb-4 ${
                        masteredVocabIds.includes(currentVocab.id)
                          ? 'bg-green-500 hover:bg-green-600 text-white'
                          : 'bg-gray-100 hover:bg-green-100 text-gray-700 border-2 border-dashed border-gray-300'
                      }`}
                    >
                      {masteredVocabIds.includes(currentVocab.id)
                        ? <><CheckCircle2 size={22} /> 외웠어요! (완료 체크됨)</>
                        : <><Circle size={22} /> 다 외웠으면 눌러서 체크하세요</>}
                    </button>

                    <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                      <button
                        onClick={() => setVocabIndex(i => Math.max(0, i - 1))}
                        disabled={vocabIndex === 0}
                        className={`flex items-center gap-1 px-4 sm:px-5 py-2.5 rounded-xl font-bold text-sm ${vocabIndex === 0 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-amber-100 text-amber-800 hover:bg-amber-200'}`}
                      >
                        <ChevronLeft size={20} /> 이전 단어
                      </button>
                      <button
                        onClick={() => setVocabIndex(i => Math.min(currentDayWords.length - 1, i + 1))}
                        disabled={vocabIndex >= currentDayWords.length - 1}
                        className={`flex items-center gap-1 px-4 sm:px-5 py-2.5 rounded-xl font-bold text-sm ${vocabIndex >= currentDayWords.length - 1 ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-amber-100 text-amber-800 hover:bg-amber-200'}`}
                      >
                        다음 단어 <ChevronRight size={20} />
                      </button>
                    </div>
                  </div>
                )}

                {/* 2-B. 한눈에 보기 */}
                {vocabSubMode === 'list' && (
                  <div className="space-y-3">
                    {currentDayWords.map((item, idx) => {
                      const done = masteredVocabIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => { setVocabIndex(idx); setVocabSubMode('card'); }}
                          className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            done ? 'bg-green-50 border-green-300' : 'bg-white border-amber-200 hover:border-amber-400 shadow-sm'
                          }`}
                        >
                          <div className="space-y-1 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="bg-amber-200 text-amber-900 text-xs font-extrabold px-2 py-0.5 rounded-full">
                                {idx + 1}
                              </span>
                              <span className="font-extrabold text-lg text-gray-900">
                                {item.isIdiom ? `★ ${item.word}` : item.word}
                              </span>
                              <span className="font-bold text-sm text-blue-700">{item.meaning}</span>
                              {item.testDate && (
                                <span className="text-[11px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-bold">
                                  {item.testDate}
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-bold text-gray-800 pl-1">
                              {item.sentence ? renderHighlightedSentence(item.sentence, item.word) : '(예문 미등록)'}
                            </p>
                            <p className="text-xs text-gray-500 pl-1">
                              {[item.pronunciation, item.korean].filter(Boolean).join(' · ')}
                            </p>
                            {item.idiomTip && (
                              <p className="text-[11px] font-bold text-purple-700 pl-1">💡 {item.idiomTip}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                            <button
                              onClick={(e) => { e.stopPropagation(); speak(item.sentence || item.word, 0.9); }}
                              className="p-2.5 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition-colors"
                              title={item.sentence ? '문장 듣기' : '단어 듣기'}
                            >
                              <Volume2 size={18} />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleToggleMastered(item.id); }}
                              className={`p-2 rounded-full transition-colors ${done ? 'text-green-600 bg-green-100' : 'text-gray-400 bg-gray-100 hover:bg-green-100 hover:text-green-600'}`}
                              title="외웠어요 체크"
                            >
                              {done ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 2-C. 빈칸 퀴즈 */}
                {vocabSubMode === 'quiz' && (
                  <div className="bg-white rounded-2xl shadow-xl p-5 sm:p-7 border-4 border-blue-200">
                    {quizDone ? (
                      <div className="text-center py-6 space-y-4">
                        <div className="text-5xl">🎉</div>
                        <h3 className="text-2xl font-extrabold text-gray-900">
                          Day {safeVocabDay} 퀴즈 완료!
                        </h3>
                        <p className="text-lg font-bold text-blue-600">
                          {quizQuestions.length}문제 중 {quizScore}문제 정답!
                        </p>
                        <div className="flex flex-wrap justify-center gap-2 pt-2">
                          <button
                            onClick={() => startDayQuiz(currentDayWords)}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-md"
                          >
                            다시 풀기
                          </button>
                          <button
                            onClick={handleJumpNextIncompleteDay}
                            className="bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-md"
                          >
                            다음 Day로 이동
                          </button>
                        </div>
                      </div>
                    ) : quizQuestions.length > 0 && quizQuestions[quizIndex] ? (
                      <div>
                        <div className="flex justify-between items-center mb-4">
                          <span className="bg-blue-100 text-blue-800 text-xs font-extrabold px-2.5 py-1 rounded-full">
                            빈칸 퀴즈
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-gray-500">
                            {quizIndex + 1} / {quizQuestions.length}
                          </span>
                        </div>
                        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 sm:p-5 text-center mb-5">
                          <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mb-2">
                            {buildBlankSentence(quizQuestions[quizIndex].target.sentence, quizQuestions[quizIndex].target.word)}
                          </p>
                          <p className="text-sm font-bold text-gray-600">
                            해석: {quizQuestions[quizIndex].target.korean}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                          {quizQuestions[quizIndex].choices.map((choice) => {
                            const isPicked = quizSelected === choice.id;
                            const isCorrect = choice.id === quizQuestions[quizIndex].target.id;
                            let cls = 'bg-white border-gray-200 hover:bg-blue-50 text-gray-800';
                            if (quizSelected !== null) {
                              if (isCorrect) cls = 'bg-green-100 border-green-500 text-green-900';
                              else if (isPicked) cls = 'bg-red-100 border-red-400 text-red-800';
                              else cls = 'bg-gray-50 border-gray-200 text-gray-400';
                            }
                            return (
                              <button
                                key={choice.id}
                                disabled={quizSelected !== null}
                                onClick={() => {
                                  setQuizSelected(choice.id);
                                  if (choice.id === quizQuestions[quizIndex].target.id) {
                                    setQuizScore(s => s + 1);
                                    speak(quizQuestions[quizIndex].target.sentence, 0.95);
                                  }
                                }}
                                className={`p-3.5 rounded-xl border-2 font-extrabold text-base transition-all ${cls}`}
                              >
                                {choice.word}
                              </button>
                            );
                          })}
                        </div>

                        {quizSelected !== null && (
                          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-gray-100">
                            <div className="text-sm font-bold">
                              {quizSelected === quizQuestions[quizIndex].target.id
                                ? <span className="text-green-600">⭕ 정답이에요!</span>
                                : <span className="text-red-600">❌ 정답은 '{quizQuestions[quizIndex].target.word}' 이에요.</span>}
                              <span className="text-gray-500 ml-2 text-xs">({quizQuestions[quizIndex].target.meaning})</span>
                            </div>
                            <button
                              onClick={() => {
                                if (quizIndex < quizQuestions.length - 1) {
                                  setQuizIndex(i => i + 1);
                                  setQuizSelected(null);
                                } else {
                                  setQuizDone(true);
                                }
                              }}
                              className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm"
                            >
                              {quizIndex < quizQuestions.length - 1 ? '다음 문제' : '결과 보기'}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-gray-500 text-sm font-bold">
                        {currentDayWords.some(w => String(w.sentence || '').trim())
                          ? '퀴즈 문제를 준비하고 있습니다...'
                          : '이 Day 단어들에 예문이 아직 등록되어 있지 않습니다.'}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* --- 2-B. 영문법 학습 모드 --- */}
        {mode === 'grammar' && (
          <div className="space-y-4">
            {/* 상단 단원 선택 바 */}
            <div className="bg-white rounded-2xl shadow-md p-4 border-2 border-indigo-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GraduationCap className="text-indigo-600" size={22} />
                  <h2 className="text-lg font-extrabold text-indigo-900">영문법 공부방</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => openLockModal(answerLockConfig ? 'change' : 'setup')}
                    className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full border transition-colors ${
                      answerLockConfig
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                        : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                    }`}
                  >
                    <ShieldCheck size={14} />
                    {answerLockConfig ? '정답 비밀번호 설정됨' : '정답 비밀번호 설정'}
                  </button>
                  <button
                    onClick={() => { setManageTab('grammar'); setMode('manage'); }}
                    className="inline-flex items-center gap-1 text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-full"
                  >
                    <Camera size={14} /> 책 사진 등록
                  </button>
                </div>
              </div>

              {grammarUnits.length === 0 ? (
                <div className="text-center py-6 text-gray-500 text-sm">
                  아직 등록된 영문법 단원이 없습니다. 위의 <strong>책 사진 등록</strong> 버튼을 눌러 추가해 주세요.
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <select
                    value={activeGrammarUnit?.id || ''}
                    onChange={(e) => {
                      const nextId = Number(e.target.value);
                      setSelectedGrammarUnitId(nextId);
                      setGrammarUserAnswers({});
                      setGrammarChecked(false);
                    }}
                    className="flex-1 min-w-0 bg-indigo-50 border border-indigo-300 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-extrabold text-indigo-900 focus:ring-2 focus:ring-indigo-400 outline-none"
                  >
                    {grammarUnits.map(unit => {
                      const isDone = grammarCompletedIds.includes(unit.id);
                      return (
                        <option key={unit.id} value={unit.id}>
                          {isDone ? '✓ ' : ''}{unit.unit} (규칙 {(unit.rules || []).length} · 문제 {(unit.questions || []).length})
                        </option>
                      );
                    })}
                  </select>
                  {activeGrammarUnit && (
                    <button
                      type="button"
                      onClick={() => handleDeleteGrammarUnit(activeGrammarUnit.id)}
                      className="inline-flex items-center gap-1 px-3 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl text-xs font-extrabold shrink-0"
                      title="선택한 영문법 단원 삭제"
                    >
                      <Trash2 size={14} /> 단원 삭제
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 선택한 단원 학습 영역 */}
            {activeGrammarUnit && (
              <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-indigo-100 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                  <div>
                    <h3 className="text-xl font-extrabold text-gray-900">{activeGrammarUnit.unit}</h3>
                    {activeGrammarUnit.topic && (
                      <p className="text-sm font-bold text-indigo-600 mt-0.5">{activeGrammarUnit.topic}</p>
                    )}
                    {activeGrammarUnit.summary && (
                      <p className="text-xs sm:text-sm text-gray-600 mt-1">{activeGrammarUnit.summary}</p>
                    )}
                  </div>
                  <button
                    onClick={() => toggleGrammarUnitCompleted(activeGrammarUnit.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border shrink-0 transition-colors ${
                      grammarCompletedIds.includes(activeGrammarUnit.id)
                        ? 'bg-emerald-500 text-white border-emerald-600'
                        : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {grammarCompletedIds.includes(activeGrammarUnit.id) ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    {grammarCompletedIds.includes(activeGrammarUnit.id) ? '공부 완료!' : '완료 체크'}
                  </button>
                </div>

                {/* 서브 탭 3종 */}
                <div className="grid grid-cols-3 bg-indigo-50 p-1 rounded-xl border border-indigo-200 gap-1">
                  <button
                    onClick={() => setGrammarSubTab('concepts')}
                    className={`py-2.5 rounded-lg font-extrabold text-xs sm:text-sm transition-all ${
                      grammarSubTab === 'concepts' ? 'bg-indigo-600 text-white shadow' : 'text-indigo-700 hover:bg-white'
                    }`}
                  >
                    핵심 개념 ({(activeGrammarUnit.rules || []).length})
                  </button>
                  <button
                    onClick={() => setGrammarSubTab('quiz')}
                    className={`py-2.5 rounded-lg font-extrabold text-xs sm:text-sm transition-all ${
                      grammarSubTab === 'quiz' ? 'bg-indigo-600 text-white shadow' : 'text-indigo-700 hover:bg-white'
                    }`}
                  >
                    문제 풀기 ({(activeGrammarUnit.questions || []).length})
                  </button>
                  <button
                    onClick={() => {
                      requireAnswerUnlock(() => setGrammarSubTab('answers'));
                    }}
                    className={`py-2.5 rounded-lg font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1 transition-all ${
                      grammarSubTab === 'answers' ? 'bg-emerald-600 text-white shadow' : 'text-emerald-700 hover:bg-white'
                    }`}
                  >
                    {answerLockConfig && !answerUnlocked ? <Lock size={14} /> : <Unlock size={14} />}
                    정답 페이지
                  </button>
                </div>

                {/* 2-B-1. 핵심 개념 & 예문 */}
                {grammarSubTab === 'concepts' && (
                  <div className="space-y-4">
                    <div className="flex justify-end">
                      <button
                        onClick={() => setGrammarShowTranslation(v => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-full"
                      >
                        {grammarShowTranslation ? <EyeOff size={14} /> : <Eye size={14} />}
                        {grammarShowTranslation ? '발음·해석 숨기기' : '발음·해석 보기'}
                      </button>
                    </div>
                    {(activeGrammarUnit.rules || []).length === 0 ? (
                      <div className="text-center py-8 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
                        등록된 핵심 개념이 없습니다. 관리 탭에서 책 사진을 올리거나 직접 추가해 보세요.
                      </div>
                    ) : (
                      (activeGrammarUnit.rules || []).map((r, idx) => (
                        <div key={idx} className="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-4 space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="bg-indigo-600 text-white text-xs font-extrabold px-2.5 py-0.5 rounded-full">
                              핵심 {idx + 1}
                            </span>
                            <h4 className="font-extrabold text-indigo-900 text-base sm:text-lg">{r.title}</h4>
                          </div>
                          <p className="text-sm text-gray-700 font-medium">{r.rule}</p>
                          {r.example && (
                            <div className="bg-white rounded-xl p-3 border border-indigo-100 flex items-start justify-between gap-2">
                              <div className="space-y-0.5">
                                <p className="text-base sm:text-lg font-extrabold text-gray-900">{r.example}</p>
                                {grammarShowTranslation && r.pronunciation && (
                                  <p className="text-xs text-indigo-600 font-semibold">{r.pronunciation}</p>
                                )}
                                {grammarShowTranslation && r.korean && (
                                  <p className="text-xs sm:text-sm text-gray-600">{r.korean}</p>
                                )}
                              </div>
                              <button
                                onClick={() => speak(r.example)}
                                className="p-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-full shrink-0"
                                title="원어민 발음 듣기"
                              >
                                <Volume2 size={18} />
                              </button>
                            </div>
                          )}
                          {r.tip && (
                            <p className="text-xs font-bold text-purple-700 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-lg inline-block">
                              💡 {r.tip}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* 2-B-2. 문제 풀기 */}
                {grammarSubTab === 'quiz' && (
                  <div className="space-y-4">
                    {(activeGrammarUnit.questions || []).length === 0 ? (
                      <div className="text-center py-8 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-xl">
                        등록된 연습문제가 없습니다. 관리 탭에서 문제 페이지를 등록해 보세요.
                      </div>
                    ) : (
                      <>
                        {(activeGrammarUnit.questions || []).map((q, idx) => {
                          const userAns = grammarUserAnswers[q.id] || '';
                          const isCorrect = grammarChecked && normalizeAnswer(userAns) === normalizeAnswer(q.answer);
                          const isWrong = grammarChecked && !isCorrect;
                          return (
                            <div
                              key={q.id}
                              className={`rounded-2xl p-4 border-2 space-y-3 ${
                                isCorrect
                                  ? 'bg-emerald-50 border-emerald-300'
                                  : isWrong
                                  ? 'bg-rose-50 border-rose-300'
                                  : 'bg-slate-50 border-slate-200'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                <span className="bg-indigo-600 text-white text-xs font-extrabold px-2 py-0.5 rounded-full shrink-0 mt-0.5">
                                  Q{idx + 1}
                                </span>
                                <p className="font-bold text-gray-900 text-sm sm:text-base">{q.question}</p>
                              </div>

                              {Array.isArray(q.options) && q.options.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  {q.options.map((opt, oi) => (
                                    <button
                                      key={oi}
                                      onClick={() => {
                                        setGrammarUserAnswers(prev => ({ ...prev, [q.id]: opt }));
                                        setGrammarChecked(false);
                                      }}
                                      className={`py-2 px-3 rounded-xl text-sm font-bold border transition-all text-left ${
                                        userAns === opt
                                          ? 'bg-indigo-600 text-white border-indigo-700'
                                          : 'bg-white text-gray-700 border-gray-300 hover:bg-indigo-50'
                                      }`}
                                    >
                                      {oi + 1}. {opt}
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <input
                                  type="text"
                                  value={userAns}
                                  onChange={(e) => {
                                    setGrammarUserAnswers(prev => ({ ...prev, [q.id]: e.target.value }));
                                    setGrammarChecked(false);
                                  }}
                                  placeholder="여기에 답을 써 보세요"
                                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-white text-sm font-bold focus:ring-2 focus:ring-indigo-400 outline-none"
                                />
                              )}

                              {grammarChecked && (
                                <div className="text-xs sm:text-sm font-bold">
                                  {isCorrect ? (
                                    <span className="text-emerald-700">⭕ 정답이에요! 참 잘했어요!</span>
                                  ) : (
                                    <span className="text-rose-700">
                                      ❌ 다시 생각해 보세요! (정답과 해설은 &lsquo;정답 페이지&rsquo;에서 비밀번호 확인 후 볼 수 있어요.)
                                    </span>
                                  )}
                                  {answerUnlocked && q.explanation && (
                                    <p className="text-xs text-gray-700 mt-1 font-normal bg-white/80 rounded-lg p-2 border border-gray-200">
                                      💡 정답: <strong>{q.answer}</strong> · {q.explanation}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        <div className="flex flex-wrap gap-2 pt-2">
                          <button
                            onClick={() => setGrammarChecked(true)}
                            className="flex-1 min-w-[140px] bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-extrabold text-sm shadow-sm flex items-center justify-center gap-1.5"
                          >
                            <Check size={17} /> 내 답 채점하기
                          </button>
                          <button
                            onClick={() => { setGrammarUserAnswers({}); setGrammarChecked(false); }}
                            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-3 rounded-xl font-bold text-sm flex items-center gap-1.5"
                          >
                            <RotateCcw size={16} /> 다시 풀기
                          </button>
                          <button
                            onClick={() => requireAnswerUnlock(() => setGrammarSubTab('answers'))}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-xl font-extrabold text-sm flex items-center gap-1.5 shadow-sm"
                          >
                            {answerLockConfig && !answerUnlocked ? <Lock size={16} /> : <Unlock size={16} />}
                            정답·해설 보기
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* 2-B-3. 정답 페이지 (비밀번호 보호) */}
                {grammarSubTab === 'answers' && (
                  answerLockConfig && !answerUnlocked ? (
                    <div className="text-center py-10 bg-gray-50 rounded-2xl border-2 border-dashed border-emerald-300 space-y-3">
                      <Lock className="mx-auto text-emerald-600" size={40} />
                      <h4 className="text-lg font-extrabold text-gray-800">정답 페이지가 잠겨 있어요</h4>
                      <p className="text-xs sm:text-sm text-gray-600">설정된 비밀번호를 입력해야 정답과 해설을 볼 수 있습니다.</p>
                      <button
                        onClick={() => openLockModal('unlock')}
                        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-extrabold text-sm shadow"
                      >
                        <KeyRound size={16} /> 비밀번호 입력하기
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border border-emerald-300 rounded-xl p-3">
                        <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                          <Unlock size={17} />
                          {answerLockConfig ? '정답 페이지 잠금 해제됨' : '비밀번호가 아직 설정되지 않았습니다'}
                        </div>
                        {answerLockConfig ? (
                          <button
                            onClick={() => {
                              setAnswerUnlocked(false);
                              setWorksheetAnswersUnlocked(false);
                              setGrammarSubTab('quiz');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 px-3 py-1.5 rounded-lg"
                          >
                            <Lock size={13} /> 다시 잠그기
                          </button>
                        ) : (
                          <button
                            onClick={() => openLockModal('setup')}
                            className="inline-flex items-center gap-1 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg"
                          >
                            <ShieldCheck size={13} /> 지금 비밀번호 설정하기
                          </button>
                        )}
                      </div>

                      {(activeGrammarUnit.questions || []).length > 0 && (
                        <div className="space-y-2.5">
                          <h4 className="font-extrabold text-gray-800 text-sm">문제별 정답 및 해설</h4>
                          {(activeGrammarUnit.questions || []).map((q, idx) => (
                            <div key={q.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                              <p className="text-xs sm:text-sm font-bold text-gray-700">Q{idx + 1}. {q.question}</p>
                              <p className="text-sm font-extrabold text-emerald-700">정답: {q.answer}</p>
                              {q.explanation && (
                                <p className="text-xs text-gray-600">해설: {q.explanation}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {activeGrammarUnit.answerNotes && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5">
                          <h4 className="font-extrabold text-amber-900 text-sm">책 정답 페이지 메모</h4>
                          <p className="text-xs sm:text-sm text-amber-900 whitespace-pre-line">{activeGrammarUnit.answerNotes}</p>
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}

        {/* --- 3. 쓰기·시험 모드 (쓰기지 PDF / 휴대용 PDF / 시험지 PDF / 직접 시험 보기) --- */}
        {mode === 'worksheet' && (
          <div className="space-y-5">
            {/* 상단 컨트롤 패널 (인쇄 시 숨김) */}
            <div className="bg-white rounded-2xl shadow-md p-4 sm:p-5 border-2 border-blue-200 space-y-4 print-hidden">
              {/* 서브모드 4종 */}
              <div className="grid grid-cols-2 sm:grid-cols-4 bg-blue-50 p-1 rounded-xl border border-blue-200 gap-1">
                {[
                  { key: 'writing', label: '쓰기 연습지', icon: FileText },
                  { key: 'pocket', label: '휴대용 PDF', icon: Scissors },
                  { key: 'exam', label: '시험지 프린트', icon: Printer },
                  { key: 'online', label: '직접 시험 보기', icon: ClipboardCheck }
                ].map(tab => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setWsSubMode(tab.key)}
                      className={`flex items-center justify-center gap-1 py-2.5 rounded-lg text-xs sm:text-sm font-extrabold transition-all ${
                        wsSubMode === tab.key
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-blue-800 hover:bg-white'
                      }`}
                    >
                      <Icon size={15} /> {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* 단어장 세트 + 범위 선택 */}
              <div className="space-y-2.5">
                {wsScope !== 'reading' && wsScope !== 'grammar' && vocabUnits.length > 0 && (
                  <div className="flex items-center gap-2 bg-amber-50/70 p-2 rounded-xl border border-amber-200">
                    <span className="text-xs font-extrabold text-amber-800 shrink-0">단어장 선택:</span>
                    <select
                      value={activeUnitName || ''}
                      onChange={(e) => handleSelectVocabUnit(e.target.value)}
                      className="flex-1 min-w-0 bg-white border border-amber-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-bold text-gray-800 outline-none"
                    >
                      {vocabUnits.map(unitName => {
                        const count = vocabWords.filter(w => (w.unit || DEFAULT_VOCAB_UNIT) === unitName).length;
                        return (
                          <option key={unitName} value={unitName}>
                            {unitName} ({count}개)
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-extrabold text-gray-500 mr-1">출제 범위:</span>
                  {[
                    { key: 'day', label: `Day ${safeVocabDay} (${currentDayWords.length})` },
                    ...(activeUnitTestDates.length > 0 ? [{ key: 'date', label: '시험 날짜별' }] : []),
                    { key: 'all', label: `전체 (${activeUnitWords.length}개)` },
                    { key: 'unmastered', label: `미암기 (${Math.max(0, activeUnitWords.length - unitMasteredCount)})` },
                    ...(onlineMissedItems.length > 0 ? [{ key: 'missed', label: `직전 오답 (${onlineMissedItems.length})` }] : []),
                    ...(grammarUnits.length > 0 ? [{ key: 'grammar', label: `🎓 영문법 (${grammarUnits.length}단원)` }] : []),
                    ...(wsSubMode === 'pocket' && sentences.length > 0 ? [{ key: 'reading', label: `📖 읽기 문장 (${selectedPage}p)` }] : [])
                  ].map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => setWsScope(opt.key)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors border ${
                        wsScope === opt.key
                          ? opt.key === 'reading'
                            ? 'bg-green-600 text-white border-green-700 shadow-sm'
                            : opt.key === 'grammar'
                            ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                            : 'bg-blue-500 text-white border-blue-600 shadow-sm'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-blue-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {wsScope === 'grammar' && grammarUnits.length > 0 && (
                  <div className="flex items-center gap-2 bg-indigo-50 p-2.5 rounded-xl border border-indigo-200">
                    <span className="text-xs font-extrabold text-indigo-700 shrink-0">영문법 단원:</span>
                    <select
                      value={activeGrammarUnit?.id || ''}
                      onChange={(e) => setSelectedGrammarUnitId(Number(e.target.value))}
                      className="flex-1 min-w-0 bg-white border border-indigo-300 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-bold text-indigo-900 outline-none"
                    >
                      {grammarUnits.map(unit => (
                        <option key={unit.id} value={unit.id}>
                          {unit.unit}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {wsScope === 'date' && activeUnitTestDates.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 bg-gray-50 p-2 rounded-xl border border-gray-200">
                    {activeUnitTestDates.map(dt => (
                      <button
                        key={dt}
                        onClick={() => setWsTestDate(dt)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${wsTestDate === dt ? 'bg-indigo-500 text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:bg-indigo-50'}`}
                      >
                        {dt} 시험
                      </button>
                    ))}
                  </div>
                )}

                {wsScope === 'day' && activeUnitWords.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 bg-gray-50 p-2 rounded-xl border border-gray-200">
                    <span className="text-[11px] font-bold text-gray-500 mr-1">Day:</span>
                    {Array.from({ length: totalVocabDays }, (_, idx) => {
                      const d = idx + 1;
                      return (
                        <button
                          key={d}
                          onClick={() => setSelectedVocabDay(d)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${safeVocabDay === d ? 'bg-amber-500 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
                        >
                          D{d}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 세부 옵션: 쓰기 연습지 */}
              {wsSubMode === 'writing' && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-gray-700">
                    <div className="flex items-center gap-1.5">
                      <span>반복 칸:</span>
                      {[3, 4, 5].map(n => (
                        <button
                          key={n}
                          onClick={() => setWsRepeatCount(n)}
                          className={`px-2.5 py-1 rounded-lg border ${wsRepeatCount === n ? 'bg-amber-500 text-white border-amber-600' : 'bg-white text-gray-600 border-gray-200'}`}
                        >
                          {n}회
                        </button>
                      ))}
                    </div>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={wsIncludeTracing} onChange={(e) => setWsIncludeTracing(e.target.checked)} className="accent-amber-500" />
                      첫 칸 흐린 글씨(따라 쓰기)
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={wsIncludeSentence} onChange={(e) => setWsIncludeSentence(e.target.checked)} className="accent-amber-500" />
                      예문 쓰기 칸 포함
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleDownloadPdf('writing')}
                      disabled={isGeneratingPdf || wsBaseItems.length === 0}
                      className="flex-1 min-w-[160px] flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white px-4 py-2.5 rounded-xl font-extrabold text-sm shadow-sm"
                    >
                      {isGeneratingPdf ? <><Loader className="animate-spin" size={17} /> PDF 생성 중...</> : <><Download size={17} /> 쓰기 연습지 PDF 저장</>}
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="flex items-center justify-center gap-1.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 px-4 py-2.5 rounded-xl font-bold text-sm"
                    >
                      <Printer size={17} /> 바로 인쇄
                    </button>
                  </div>
                </div>
              )}

              {/* 세부 옵션: 휴대용 PDF */}
              {wsSubMode === 'pocket' && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-gray-700">
                    <button
                      onClick={() => setWsPocketLayout('fold')}
                      className={`px-3 py-1.5 rounded-lg border ${wsPocketLayout === 'fold' ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white text-gray-700 border-gray-200'}`}
                    >
                      반 접는 포켓북
                    </button>
                    <button
                      onClick={() => setWsPocketLayout('cards')}
                      className={`px-3 py-1.5 rounded-lg border ${wsPocketLayout === 'cards' ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white text-gray-700 border-gray-200'}`}
                    >
                      잘라 쓰는 단어 카드 (8장/쪽)
                    </button>
                    {wsPocketLayout === 'cards' && (
                      <label className="inline-flex items-center gap-1.5 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-emerald-200">
                        <input type="checkbox" checked={wsPocketDoubleSided} onChange={(e) => setWsPocketDoubleSided(e.target.checked)} className="accent-emerald-600" />
                        양면 인쇄용 (긴 쪽 넘김)
                      </label>
                    )}
                    {!isPocketReading && (
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={wsIncludeSentence} onChange={(e) => setWsIncludeSentence(e.target.checked)} className="accent-emerald-600" />
                        예문·발음 포함
                      </label>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleDownloadPdf('pocket')}
                      disabled={isGeneratingPdf || wsBaseItems.length === 0}
                      className="flex-1 min-w-[160px] flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white px-4 py-2.5 rounded-xl font-extrabold text-sm shadow-sm"
                    >
                      {isGeneratingPdf ? <><Loader className="animate-spin" size={17} /> PDF 생성 중...</> : <><Download size={17} /> 휴대용 단어장 PDF 저장</>}
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="flex items-center justify-center gap-1.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 px-4 py-2.5 rounded-xl font-bold text-sm"
                    >
                      <Printer size={17} /> 바로 인쇄
                    </button>
                  </div>
                </div>
              )}

              {/* 세부 옵션: 시험지 프린트 */}
              {wsSubMode === 'exam' && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                    {[
                      { key: 'comprehensive', label: '종합 시험지 (추천)' },
                      { key: 'ko_to_en', label: '뜻→영어 쓰기' },
                      { key: 'en_to_ko', label: '영어→뜻 쓰기' },
                      { key: 'blank', label: '빈칸 채우기' },
                      { key: 'scramble', label: '어순 배열' },
                      { key: 'full_sentence', label: '문장 전체 (도전)' },
                      { key: 'mixed', label: '혼합' }
                    ].map(opt => (
                      <button
                        key={opt.key}
                        onClick={() => setWsTestType(opt.key)}
                        className={`px-2.5 py-1.5 rounded-lg border ${wsTestType === opt.key ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-700 border-gray-200 hover:bg-blue-100'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {(wsTestType === 'comprehensive' || wsTestType === 'mixed' || wsTestType === 'scramble') && (
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-gray-700 bg-white/80 p-2.5 rounded-lg border border-blue-200">
                      {(wsTestType === 'comprehensive' || wsTestType === 'mixed') && (
                        <>
                          <span className="text-blue-800">문장 난이도:</span>
                          <button
                            onClick={() => setWsSentenceStyle('scramble')}
                            className={`px-2 py-1 rounded border ${wsSentenceStyle === 'scramble' ? 'bg-purple-600 text-white border-purple-700' : 'bg-white text-gray-600 border-gray-200'}`}
                          >
                            어순 배열 (추천)
                          </button>
                          <button
                            onClick={() => setWsSentenceStyle('full')}
                            className={`px-2 py-1 rounded border ${wsSentenceStyle === 'full' ? 'bg-rose-600 text-white border-rose-700' : 'bg-white text-gray-600 border-gray-200'}`}
                          >
                            전체 쓰기 (도전)
                          </button>
                        </>
                      )}
                      {wsTestType === 'comprehensive' && (
                        <>
                          <span className="text-blue-800 ml-1">문장 수:</span>
                          <button
                            onClick={() => setWsSentenceCount('2')}
                            className={`px-2 py-1 rounded border ${wsSentenceCount === '2' ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-600 border-gray-200'}`}
                          >
                            2문장
                          </button>
                          <button
                            onClick={() => setWsSentenceCount('all')}
                            className={`px-2 py-1 rounded border ${wsSentenceCount === 'all' ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-600 border-gray-200'}`}
                          >
                            전체
                          </button>
                        </>
                      )}
                      {(wsSentenceStyle === 'scramble' || wsTestType === 'scramble') && (
                        <label className="inline-flex items-center gap-1 cursor-pointer ml-1">
                          <input type="checkbox" checked={wsKeepCapital} onChange={(e) => setWsKeepCapital(e.target.checked)} className="accent-purple-600" />
                          대문자·마침표 유지
                        </label>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-gray-700">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={wsShowHint} onChange={(e) => setWsShowHint(e.target.checked)} className="accent-blue-600" />
                      첫 글자 힌트 표시
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={wsIncludeAnswerKey} onChange={(e) => setWsIncludeAnswerKey(e.target.checked)} className="accent-blue-600" />
                      정답지 별도 페이지 포함
                    </label>
                    <button
                      onClick={() => setWsSeed(s => s + 13)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-700 border border-blue-300 rounded-lg"
                    >
                      <Shuffle size={13} /> 문제 순서 섞기
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleDownloadPdf('exam')}
                      disabled={isGeneratingPdf || wsBaseItems.length === 0}
                      className="flex-1 min-w-[160px] flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white px-4 py-2.5 rounded-xl font-extrabold text-sm shadow-sm"
                    >
                      {isGeneratingPdf ? <><Loader className="animate-spin" size={17} /> PDF 생성 중...</> : <><Download size={17} /> 시험지 PDF 저장</>}
                    </button>
                    <button
                      onClick={() => window.print()}
                      className="flex items-center justify-center gap-1.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 px-4 py-2.5 rounded-xl font-bold text-sm"
                    >
                      <Printer size={17} /> 바로 인쇄
                    </button>
                  </div>
                </div>
              )}

              {/* 세부 옵션: 온라인 시험 */}
              {wsSubMode === 'online' && (
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                    {[
                      { key: 'comprehensive', label: '종합 시험 (추천)' },
                      { key: 'ko_to_en', label: '뜻→영어 쓰기' },
                      { key: 'en_to_ko', label: '영어→뜻 쓰기' },
                      { key: 'blank', label: '빈칸 채우기' },
                      { key: 'scramble', label: '어순 배열 (조립)' },
                      { key: 'full_sentence', label: '문장 전체 (도전)' },
                      { key: 'mc_meaning', label: '객관식 뜻 고르기' }
                    ].map(opt => (
                      <button
                        key={opt.key}
                        onClick={() => setOnlineTestType(opt.key)}
                        className={`px-2.5 py-1.5 rounded-lg border ${onlineTestType === opt.key ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-white text-gray-700 border-gray-200 hover:bg-indigo-100'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {(onlineTestType === 'comprehensive' || onlineTestType === 'scramble') && (
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-gray-700">
                      {onlineTestType === 'comprehensive' && (
                        <>
                          <button
                            onClick={() => setWsSentenceStyle('scramble')}
                            className={`px-2 py-1 rounded border ${wsSentenceStyle === 'scramble' ? 'bg-purple-600 text-white border-purple-700' : 'bg-white text-gray-600 border-gray-200'}`}
                          >
                            Part C: 어순 배열
                          </button>
                          <button
                            onClick={() => setWsSentenceStyle('full')}
                            className={`px-2 py-1 rounded border ${wsSentenceStyle === 'full' ? 'bg-rose-600 text-white border-rose-700' : 'bg-white text-gray-600 border-gray-200'}`}
                          >
                            Part C: 전체 쓰기
                          </button>
                          <button
                            onClick={() => setWsSentenceCount(c => (c === '2' ? 'all' : '2'))}
                            className="px-2 py-1 rounded border bg-white text-indigo-700 border-indigo-200"
                          >
                            문장 수: {wsSentenceCount === '2' ? '2문장' : '전체'}
                          </button>
                        </>
                      )}
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input type="checkbox" checked={wsKeepCapital} onChange={(e) => setWsKeepCapital(e.target.checked)} className="accent-purple-600" />
                        대문자·마침표 유지
                      </label>
                      <button
                        onClick={() => buildOnlineExam(wsBaseItems, onlineTestType, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-300 rounded-lg ml-auto"
                      >
                        <Shuffle size={13} /> 새로 섞어 출제
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 데이터 없음 안내 */}
            {wsBaseItems.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-md p-10 text-center border-2 border-dashed border-gray-300">
                <p className="font-bold text-gray-600">선택한 범위에 단어·문장이 없습니다.</p>
                <p className="text-xs text-gray-400 mt-1">다른 출제 범위를 선택하거나 관리 탭에서 단어를 추가해 주세요.</p>
              </div>
            ) : (
              <>
                {/* 3-A. 쓰기 연습지 미리보기 */}
                {wsSubMode === 'writing' && (
                  <div className="bg-white rounded-2xl shadow-lg p-5 sm:p-7 border border-gray-200 print:shadow-none print:border-0 print:p-0">
                    <div className="border-2 border-amber-400 bg-amber-50 rounded-xl p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 print-break-avoid">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-amber-900">영어 단어 · 숙어 쓰기 연습지</h2>
                        <p className="text-xs sm:text-sm font-bold text-amber-800 mt-0.5">{wsUnitLabel} · {wsSubtitle}</p>
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-gray-700 space-y-1">
                        <p>날짜: _______________</p>
                        <p>이름: _______________</p>
                      </div>
                    </div>
                    <div className="space-y-4">
                      {wsBaseItems.map((item, idx) => (
                        <div key={item.id} className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 print-break-avoid">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="bg-amber-500 text-white text-xs font-extrabold px-2 py-0.5 rounded-full">{idx + 1}</span>
                              <span className="font-extrabold text-lg text-slate-900">{item.isIdiom ? `★ ${item.word}` : item.word}</span>
                              <span className="font-bold text-sm text-blue-700">{item.meaning}</span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {[item.testDate, item.engMeaning].filter(Boolean).join(' · ')}
                            </span>
                          </div>
                          <div className={`grid gap-2 ${wsRepeatCount === 3 ? 'grid-cols-3' : wsRepeatCount === 5 ? 'grid-cols-5' : 'grid-cols-4'}`}>
                            {Array.from({ length: wsRepeatCount }, (_, c) => (
                              <FourLineBox
                                key={c}
                                height={48}
                                traceText={wsIncludeTracing && c === 0 ? item.word : ''}
                              />
                            ))}
                          </div>
                          {wsIncludeSentence && String(item.sentence || '').trim() && (
                            <div className="mt-2.5 pt-2 border-t border-slate-200">
                              <p className="text-xs font-bold text-slate-700 mb-1">
                                예문: {item.sentence} <span className="text-slate-500 font-medium">({item.korean})</span>
                              </p>
                              <FourLineBox
                                height={48}
                                traceText={wsIncludeTracing ? item.sentence : ''}
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3-B. 휴대용 PDF 미리보기 */}
                {wsSubMode === 'pocket' && (
                  <div className="bg-white rounded-2xl shadow-lg p-5 sm:p-6 border border-gray-200 print:shadow-none print:border-0 print:p-0">
                    <div className="border-2 border-emerald-500 bg-emerald-50 rounded-xl p-4 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 print-break-avoid">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-emerald-900">
                          {isPocketReading ? '휴대용 영어 읽기 미니북' : '휴대용 영어 단어 · 숙어장'}
                        </h2>
                        <p className="text-xs sm:text-sm font-bold text-emerald-800 mt-0.5">{wsUnitLabel} · {wsSubtitle}</p>
                      </div>
                      <span className="text-xs font-bold text-red-600 bg-white px-2.5 py-1 rounded-full border border-red-200">
                        {wsPocketLayout === 'fold' ? '점선을 따라 반 접어 사용!' : wsPocketDoubleSided ? '양면 인쇄(긴 쪽 넘김) 후 절단!' : '점선 절단 + ○ 고리 펀칭!'}
                      </span>
                    </div>

                    {wsPocketLayout === 'fold' ? (
                      <div className="space-y-2">
                        {wsBaseItems.map((item, idx) => (
                          <div key={item.id} className="grid grid-cols-2 border border-slate-300 rounded-lg overflow-hidden print-break-avoid">
                            <div className="p-3 bg-white border-r-2 border-dashed border-red-400">
                              <div className="flex justify-between text-[11px] font-bold text-emerald-700 mb-1">
                                <span>#{idx + 1}{item.isIdiom ? ' ★숙어' : ''}</span>
                                <span className="text-slate-400">□ □ □</span>
                              </div>
                              {!isPocketReading && <p className="font-extrabold text-base text-slate-900">{item.word}</p>}
                              {(wsIncludeSentence || isPocketReading) && item.sentence && (
                                <p className="text-xs font-bold text-slate-700 mt-0.5">{item.sentence}</p>
                              )}
                              {item.pronunciation && <p className="text-[11px] text-blue-600 mt-0.5">{item.pronunciation}</p>}
                            </div>
                            <div className="p-3 bg-slate-50 flex flex-col justify-center">
                              {!isPocketReading && <p className="font-extrabold text-base text-blue-700">{item.meaning}</p>}
                              {(wsIncludeSentence || isPocketReading) && item.korean && (
                                <p className="text-xs font-bold text-slate-700 mt-0.5">{item.korean}</p>
                              )}
                              {item.idiomTip && <p className="text-[11px] font-bold text-purple-700 mt-1">💡 {item.idiomTip}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {wsBaseItems.map((item, idx) => (
                          <div key={item.id} className="border-2 border-dashed border-slate-400 rounded-2xl p-4 bg-white print-break-avoid">
                            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-2">
                              <span className="flex items-center gap-1.5">
                                <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-slate-400" />
                                #{idx + 1}{item.testDate ? ` · ${item.testDate}` : ''}{item.isIdiom ? ' · 숙어' : ''}
                              </span>
                              <span>□ □ □</span>
                            </div>
                            {!isPocketReading && <p className="text-xl font-extrabold text-center text-slate-900 my-1">{item.word}</p>}
                            {(wsIncludeSentence || isPocketReading) && item.sentence && (
                              <p className="text-xs font-bold text-center text-slate-700">{item.sentence}</p>
                            )}
                            {item.pronunciation && <p className="text-[11px] text-center text-blue-600">{item.pronunciation}</p>}
                            <div className="border-t border-slate-200 mt-3 pt-2 text-center">
                              {!isPocketReading && <p className="font-extrabold text-sm text-blue-700">{item.meaning}</p>}
                              {item.korean && <p className="text-xs text-slate-600">{item.korean}</p>}
                              {item.idiomTip && <p className="text-[11px] font-bold text-purple-700 mt-0.5">💡 {item.idiomTip}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 3-C. 시험지 프린트 미리보기 */}
                {wsSubMode === 'exam' && (
                  <div className="bg-white rounded-2xl shadow-lg p-5 sm:p-7 border border-gray-200 print:shadow-none print:border-0 print:p-0">
                    <div className="border-2 border-blue-600 bg-blue-50 rounded-xl p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 print-break-avoid">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-blue-900">영어 단어 · 숙어 확인 시험지</h2>
                        <p className="text-xs sm:text-sm font-bold text-blue-800 mt-0.5">{wsUnitLabel} · {wsSubtitle}</p>
                        <p className="text-[11px] font-semibold text-slate-600 mt-0.5">유형: {getExamTypeLabel(wsTestType, wsSentenceStyle)}</p>
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-slate-700 space-y-1">
                        <p>날짜: _____________</p>
                        <p>이름: _____________</p>
                        <p className="text-red-600">점수: &nbsp;&nbsp;&nbsp;&nbsp; / {wsExamSections.reduce((a, s) => a + s.questions.length, 0)}</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {wsExamSections.map((sec) => (
                        <div key={sec.id} className="space-y-2.5">
                          {sec.title && (
                            <div className="bg-blue-900 text-white rounded-lg px-4 py-2.5 print-break-avoid">
                              <h3 className="font-extrabold text-sm sm:text-base">{sec.title}</h3>
                              <p className="text-[11px] text-blue-100">{sec.desc}</p>
                            </div>
                          )}
                          {sec.questions.map((q) => {
                            const item = q.item;
                            return (
                              <div key={q.qid} className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 print-break-avoid">
                                <div className="flex items-start gap-2.5">
                                  <span className="bg-blue-600 text-white text-xs font-extrabold px-2 py-1 rounded-md shrink-0 mt-0.5">
                                    {q.num}
                                  </span>
                                  <div className="flex-1 space-y-2">
                                    {q.qType === 'ko_to_en' && (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                                        <div>
                                          <p className="font-extrabold text-base sm:text-lg text-slate-900">
                                            {item.isIdiom ? '[숙어] ' : ''}{item.meaning}
                                          </p>
                                          {wsShowHint && (
                                            <p className="text-xs text-slate-500">힌트: {buildFirstLetterHint(item.word, false)}</p>
                                          )}
                                        </div>
                                        <FourLineBox height={44} />
                                      </div>
                                    )}
                                    {q.qType === 'en_to_ko' && (
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                                        <div>
                                          <p className="font-extrabold text-lg sm:text-xl text-slate-900">
                                            {item.isIdiom ? `★ ${item.word}` : item.word}
                                          </p>
                                          {wsShowHint && item.engMeaning && (
                                            <p className="text-xs text-slate-500 mt-0.5">({item.engMeaning})</p>
                                          )}
                                        </div>
                                        <div className="h-10 border border-slate-400 rounded-lg bg-white flex items-center px-3 text-xs text-slate-400">
                                          한글 뜻 쓰기
                                        </div>
                                      </div>
                                    )}
                                    {q.qType === 'blank' && (
                                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                                        <div className="sm:col-span-2">
                                          <p className="font-bold text-base text-slate-900">{buildBlankSentence(item.sentence, item.word)}</p>
                                          <p className="text-xs text-slate-600 mt-0.5">
                                            {item.korean}
                                            {wsShowHint && ` (${buildFirstLetterHint(item.word, false)})`}
                                          </p>
                                        </div>
                                        <FourLineBox height={44} />
                                      </div>
                                    )}
                                    {q.qType === 'scramble' && (
                                      <div className="space-y-2">
                                        <p className="font-bold text-sm sm:text-base text-slate-900">{item.korean}</p>
                                        <div className="flex flex-wrap gap-1.5 bg-purple-50 border border-purple-200 rounded-lg p-2">
                                          {q.tokens.map((tok, ti) => (
                                            <span key={ti} className="bg-white border border-purple-300 text-purple-900 font-bold text-xs sm:text-sm px-2 py-0.5 rounded-md">
                                              {tok}
                                            </span>
                                          ))}
                                        </div>
                                        <FourLineBox height={46} />
                                      </div>
                                    )}
                                    {q.qType === 'full_sentence' && (
                                      <div className="space-y-1.5">
                                        <p className="font-bold text-sm sm:text-base text-slate-900">{item.korean}</p>
                                        {wsShowHint && (
                                          <p className="text-xs font-semibold text-slate-500">
                                            힌트: {buildFirstLetterHint(item.sentence, true)}
                                          </p>
                                        )}
                                        <FourLineBox height={48} />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>

                    {wsIncludeAnswerKey && (
                      <div className="mt-8 pt-6 border-t-2 border-dashed border-emerald-400 print-page-break">
                        <div className="bg-emerald-50 border-2 border-emerald-500 rounded-xl p-4 mb-4 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="text-lg font-extrabold text-emerald-900">정답지 (채점용)</h3>
                            <p className="text-xs text-emerald-700">{wsUnitLabel} · {wsSubtitle}</p>
                          </div>
                          {answerLockConfig && worksheetAnswersUnlocked && (
                            <button
                              onClick={() => { setWorksheetAnswersUnlocked(false); setAnswerUnlocked(false); }}
                              className="print-hidden inline-flex items-center gap-1 text-xs font-bold bg-white text-emerald-800 border border-emerald-300 px-3 py-1.5 rounded-lg"
                            >
                              <Lock size={13} /> 정답지 잠그기
                            </button>
                          )}
                        </div>
                        {answerLockConfig && !worksheetAnswersUnlocked ? (
                          <div className="print-hidden text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-emerald-300 space-y-2.5">
                            <Lock className="mx-auto text-emerald-600" size={32} />
                            <p className="text-sm font-extrabold text-gray-800">정답지가 비밀번호로 보호되어 있습니다.</p>
                            <button
                              onClick={() => openLockModal('unlock', () => setWorksheetAnswersUnlocked(true))}
                              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-extrabold shadow-sm"
                            >
                              <KeyRound size={14} /> 비밀번호 입력하고 정답지 보기
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                            {wsExamSections.flatMap(sec => sec.questions).map((q) => {
                              const ans = q.qType === 'en_to_ko'
                                ? q.item.meaning
                                : (q.qType === 'scramble' || q.qType === 'full_sentence')
                                ? q.item.sentence
                                : q.item.word;
                              return (
                                <div key={q.qid} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                                  <span className="font-extrabold text-emerald-700 mr-1.5">{q.num}.</span>
                                  <span className="font-bold text-slate-900">{ans}</span>
                                  {q.item.idiomTip && <p className="text-[11px] text-purple-700 mt-0.5">💡 {q.item.idiomTip}</p>}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 3-D. 직접 시험 보기 (온라인) */}
                {wsSubMode === 'online' && (
                  <div className="bg-white rounded-2xl shadow-lg p-5 sm:p-6 border-2 border-indigo-200 space-y-5 print-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                      <div>
                        <h2 className="text-lg font-extrabold text-indigo-900">직접 시험 보기</h2>
                        <p className="text-xs text-gray-500">{wsUnitLabel} · {wsSubtitle} · {getExamTypeLabel(onlineTestType, wsSentenceStyle)}</p>
                      </div>
                      {onlineSubmitted && (
                        <div className="bg-indigo-100 text-indigo-900 px-3.5 py-1.5 rounded-full font-extrabold text-sm">
                          점수: {onlineQuestions.filter(q => checkOnlineAnswer(q, onlineAnswers[q.qid])).length} / {onlineQuestions.length}
                        </div>
                      )}
                    </div>

                    {onlineQuestions.length === 0 ? (
                      <div className="text-center py-8 text-sm font-bold text-gray-500">
                        출제할 수 있는 예문이나 단어가 부족합니다. 다른 유형을 선택해 보세요.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {onlineQuestions.map((q, idx) => {
                          const prevSection = idx > 0 ? onlineQuestions[idx - 1].sectionId : null;
                          const showSecHeader = q.sectionTitle && q.sectionId !== prevSection;
                          const userVal = onlineAnswers[q.qid] || '';
                          const isCorrect = onlineSubmitted ? checkOnlineAnswer(q, userVal) : null;
                          const correctText = q.qType === 'en_to_ko'
                            ? q.item.meaning
                            : (q.qType === 'scramble' || q.qType === 'full_sentence')
                            ? q.item.sentence
                            : q.item.word;

                          // 어순 배열 탭 조립 상태
                          const pickedIdxKey = `${q.qid}_picked`;
                          const pickedIndices = Array.isArray(onlineAnswers[pickedIdxKey]) ? onlineAnswers[pickedIdxKey] : [];

                          const handlePickToken = (tokIdx) => {
                            if (onlineSubmitted || pickedIndices.includes(tokIdx)) return;
                            const nextPicked = [...pickedIndices, tokIdx];
                            const builtText = nextPicked.map(i => q.tokens[i]).join(' ');
                            setOnlineAnswers(prev => ({
                              ...prev,
                              [pickedIdxKey]: nextPicked,
                              [q.qid]: builtText
                            }));
                          };

                          const handleUnpickToken = (orderPos) => {
                            if (onlineSubmitted) return;
                            const nextPicked = pickedIndices.filter((_, p) => p !== orderPos);
                            const builtText = nextPicked.map(i => q.tokens[i]).join(' ');
                            setOnlineAnswers(prev => ({
                              ...prev,
                              [pickedIdxKey]: nextPicked,
                              [q.qid]: builtText
                            }));
                          };

                          return (
                            <React.Fragment key={q.qid}>
                              {showSecHeader && (
                                <div className="bg-indigo-900 text-white rounded-xl px-4 py-2.5 mt-2">
                                  <h3 className="font-extrabold text-sm">{q.sectionTitle}</h3>
                                  <p className="text-[11px] text-indigo-100">{q.sectionDesc}</p>
                                </div>
                              )}
                              <div
                                className={`rounded-xl border-2 p-4 space-y-2.5 transition-colors ${
                                  onlineSubmitted
                                    ? isCorrect ? 'bg-green-50 border-green-400' : 'bg-red-50 border-red-300'
                                    : 'bg-gray-50 border-gray-200'
                                }`}
                              >
                                <div className="flex items-start gap-2.5">
                                  <span className="bg-indigo-600 text-white text-xs font-extrabold px-2 py-0.5 rounded-md shrink-0 mt-0.5">
                                    {q.num}
                                  </span>
                                  <div className="flex-1 space-y-2">
                                    {q.qType === 'ko_to_en' && (
                                      <p className="font-extrabold text-base text-gray-900">
                                        {q.item.isIdiom ? '[숙어] ' : ''}{q.item.meaning}
                                      </p>
                                    )}
                                    {q.qType === 'en_to_ko' && (
                                      <div className="flex items-center gap-2">
                                        <p className="font-extrabold text-lg text-gray-900">{q.item.word}</p>
                                        <button
                                          type="button"
                                          onClick={() => speak(q.item.word, 0.9)}
                                          className="p-1.5 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200"
                                        >
                                          <Volume2 size={15} />
                                        </button>
                                      </div>
                                    )}
                                    {q.qType === 'blank' && (
                                      <div>
                                        <p className="font-bold text-base text-gray-900">{buildBlankSentence(q.item.sentence, q.item.word)}</p>
                                        <p className="text-xs text-gray-600">{q.item.korean}</p>
                                      </div>
                                    )}
                                    {q.qType === 'scramble' && (
                                      <div className="space-y-2">
                                        <p className="font-bold text-sm sm:text-base text-gray-900">{q.item.korean}</p>
                                        <div className="min-h-[44px] bg-white border-2 border-dashed border-purple-300 rounded-lg p-2 flex flex-wrap gap-1.5 items-center">
                                          {pickedIndices.length === 0 ? (
                                            <span className="text-xs text-gray-400 font-semibold">아래 단어 버튼을 차례대로 눌러 문장을 조립하세요!</span>
                                          ) : (
                                            pickedIndices.map((tokIdx, orderPos) => (
                                              <button
                                                key={`${tokIdx}-${orderPos}`}
                                                type="button"
                                                disabled={onlineSubmitted}
                                                onClick={() => handleUnpickToken(orderPos)}
                                                className="bg-purple-600 text-white px-2.5 py-1 rounded-lg text-xs sm:text-sm font-bold shadow-sm hover:bg-purple-700"
                                              >
                                                {q.tokens[tokIdx]}
                                              </button>
                                            ))
                                          )}
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                          {q.tokens.map((tok, ti) => {
                                            const used = pickedIndices.includes(ti);
                                            return (
                                              <button
                                                key={ti}
                                                type="button"
                                                disabled={onlineSubmitted || used}
                                                onClick={() => handlePickToken(ti)}
                                                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold border transition-all ${
                                                  used
                                                    ? 'bg-gray-100 text-gray-300 border-gray-200 cursor-not-allowed'
                                                    : 'bg-purple-50 text-purple-900 border-purple-300 hover:bg-purple-100 shadow-sm'
                                                }`}
                                              >
                                                {tok}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}
                                    {q.qType === 'full_sentence' && (
                                      <div>
                                        <p className="font-bold text-sm sm:text-base text-gray-900">{q.item.korean}</p>
                                        <p className="text-xs text-gray-500 mt-0.5">힌트: {buildFirstLetterHint(q.item.sentence, true)}</p>
                                      </div>
                                    )}
                                    {q.qType === 'mc_meaning' && (
                                      <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                          <p className="font-extrabold text-lg text-gray-900">{q.item.word}</p>
                                          <button
                                            type="button"
                                            onClick={() => speak(q.item.word, 0.9)}
                                            className="p-1.5 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200"
                                          >
                                            <Volume2 size={15} />
                                          </button>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                          {q.choices.map((c) => {
                                            const selected = String(userVal) === String(c.id);
                                            return (
                                              <button
                                                key={c.id}
                                                type="button"
                                                disabled={onlineSubmitted}
                                                onClick={() => setOnlineAnswers(prev => ({ ...prev, [q.qid]: String(c.id) }))}
                                                className={`p-2.5 rounded-lg border-2 text-xs sm:text-sm font-bold transition-all ${
                                                  selected
                                                    ? 'bg-indigo-600 text-white border-indigo-700'
                                                    : 'bg-white text-gray-700 border-gray-200 hover:bg-indigo-50'
                                                }`}
                                              >
                                                {c.meaning}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}

                                    {['ko_to_en', 'en_to_ko', 'blank', 'full_sentence'].includes(q.qType) && (
                                      <input
                                        type="text"
                                        value={userVal}
                                        disabled={onlineSubmitted}
                                        onChange={(e) => setOnlineAnswers(prev => ({ ...prev, [q.qid]: e.target.value }))}
                                        placeholder={
                                          q.qType === 'en_to_ko'
                                            ? '한글 뜻을 입력하세요'
                                            : q.qType === 'full_sentence'
                                            ? '영어 문장 전체를 입력하세요'
                                            : '영어 단어나 숙어를 입력하세요'
                                        }
                                        className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-gray-100"
                                      />
                                    )}

                                    {onlineSubmitted && (
                                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs sm:text-sm font-bold">
                                        <div>
                                          {isCorrect
                                            ? <span className="text-green-700">⭕ 정답!</span>
                                            : <span className="text-red-700">❌ 정답: <strong className="underline">{correctText}</strong></span>}
                                          {q.item.idiomTip && <p className="text-[11px] text-purple-700 mt-0.5">💡 {q.item.idiomTip}</p>}
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => speak(q.qType === 'scramble' || q.qType === 'full_sentence' || q.qType === 'blank' ? q.item.sentence : q.item.word, 0.9)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-full text-xs"
                                        >
                                          <Volume2 size={13} /> 들어보기
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </React.Fragment>
                          );
                        })}

                        {!onlineSubmitted ? (
                          <button
                            onClick={handleSubmitOnlineExam}
                            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-extrabold text-base shadow-md transition-all"
                          >
                            채점하기!
                          </button>
                        ) : (
                          <div className="flex flex-wrap gap-2 pt-2">
                            <button
                              onClick={handleApplyOnlineMastered}
                              disabled={onlineAppliedMastered}
                              className="flex-1 min-w-[160px] py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-xl font-bold text-sm"
                            >
                              {onlineAppliedMastered ? '✅ 외웠어요 반영 완료' : "맞힌 단어 '외웠어요' 자동 체크"}
                            </button>
                            {onlineMissedItems.length > 0 && (
                              <>
                                <button
                                  onClick={() => { setWsScope('missed'); buildOnlineExam(onlineMissedItems, onlineTestType, true); }}
                                  className="px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold text-sm"
                                >
                                  오답 {onlineMissedItems.length}개 다시 시험
                                </button>
                                <button
                                  onClick={() => handleDownloadPdf('writing', onlineMissedItems, `오답 복습 (${onlineMissedItems.length}개)`)}
                                  className="px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-sm"
                                >
                                  오답 쓰기지 PDF
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => buildOnlineExam(wsBaseItems, onlineTestType, true)}
                              className="px-4 py-3 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-xl font-bold text-sm"
                            >
                              새로 섞어 다시 풀기
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 최근 시험 기록 */}
                    {testHistory.length > 0 && (
                      <div className="pt-4 border-t border-gray-200">
                        <h3 className="text-xs font-extrabold text-gray-500 mb-2">최근 시험 기록</h3>
                        <div className="space-y-1.5">
                          {testHistory.slice(0, 5).map(rec => (
                            <div key={rec.id} className="flex flex-wrap items-center justify-between text-xs bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 gap-2">
                              <span className="font-bold text-gray-700">
                                {rec.date} · {rec.unit || activeUnitName} · {rec.scope}
                              </span>
                              <span className="font-extrabold text-indigo-700">
                                {rec.score} / {rec.total} ({Math.round((rec.score / Math.max(1, rec.total)) * 100)}점)
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* --- 4. 관리 모드 (읽기 연습 / 영단어·숙어 / 영문법 관리) --- */}
        {mode === 'manage' && (
          <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-200 print-hidden">
            {/* Gemini AI API 키 설정 카드 (공통) */}
            <div className={`mb-5 rounded-2xl border-2 p-3.5 sm:p-4 ${geminiApiKey ? 'bg-emerald-50 border-emerald-300' : 'bg-amber-50 border-amber-300'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles className={geminiApiKey ? 'text-emerald-600 shrink-0' : 'text-amber-600 shrink-0'} size={19} />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-gray-900">
                      {geminiApiKey ? 'Gemini AI 분석 연결됨 (초정밀 분석 모드)' : 'Gemini AI API 키 미설정 (기기 OCR 모드)'}
                    </p>
                    <p className="text-[11px] text-gray-600">
                      {geminiApiKey
                        ? '문제만 찍어 올려도 필요한 문법 개념·정답·해설까지 자동으로 만들어 줍니다.'
                        : '키를 등록하면 문제만 찍어도 문법·정답·해설을 훨씬 정확하게 분석해 줍니다.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGeminiKeyPanelOpen(v => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border shrink-0 ${
                    geminiApiKey
                      ? 'bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                      : 'bg-amber-500 text-white border-amber-600 hover:bg-amber-600'
                  }`}
                >
                  {geminiKeyPanelOpen ? '닫기' : geminiApiKey ? '키 관리' : 'API 키 등록'}
                </button>
              </div>

              {geminiKeyPanelOpen && (
                <form onSubmit={handleSaveAndTestGeminiKey} className="mt-3 pt-3 border-t border-black/10 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white rounded-xl p-3 border border-gray-200 text-xs">
                    <div className="space-y-0.5 text-gray-700">
                      <p className="font-extrabold text-gray-900">1단계: 구글 아이디로 로그인해 키 복사</p>
                      <p>보안상 웹앱이 직접 키를 가져올 수 없어, 아래 버튼에서 <strong>Create API key</strong> 후 복사해 주세요.</p>
                    </div>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg font-extrabold text-xs shrink-0"
                    >
                      <KeyRound size={14} /> Google AI Studio 열기
                    </a>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-extrabold text-gray-800">2단계: 복사한 Gemini API 키 붙여넣기 (이 기기에만 저장)</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showGeminiKey ? 'text' : 'password'}
                          value={geminiKeyInput}
                          onChange={(e) => setGeminiKeyInput(e.target.value)}
                          placeholder="AIza..."
                          className="w-full px-3 py-2 pr-9 rounded-xl border border-gray-300 bg-white text-xs sm:text-sm font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowGeminiKey(v => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                        >
                          {showGeminiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                      <button
                        type="submit"
                        disabled={isTestingGeminiKey}
                        className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white px-4 py-2 rounded-xl text-xs font-extrabold shrink-0"
                      >
                        {isTestingGeminiKey ? '확인 중...' : '저장·테스트'}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>

            <div className="grid grid-cols-3 bg-gray-100 p-1.5 rounded-2xl mb-6 gap-1.5 border border-gray-200">
              <button
                onClick={() => { setManageTab('reading'); setEditingVocabId(null); }}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2.5 sm:py-3 rounded-xl font-extrabold text-[11px] sm:text-sm transition-all ${
                  manageTab === 'reading'
                    ? 'bg-green-500 text-white shadow-md'
                    : 'text-gray-600 hover:bg-white'
                }`}
              >
                <BookOpen size={16} /> <span>읽기 관리</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${manageTab === 'reading' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                  {availablePages.length}p
                </span>
              </button>
              <button
                onClick={() => { setManageTab('vocab'); setEditingId(null); }}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2.5 sm:py-3 rounded-xl font-extrabold text-[11px] sm:text-sm transition-all ${
                  manageTab === 'vocab'
                    ? 'bg-amber-500 text-white shadow-md'
                    : 'text-gray-600 hover:bg-white'
                }`}
              >
                <Sparkles size={16} /> <span>단어·숙어</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${manageTab === 'vocab' ? 'bg-amber-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                  {vocabUnits.length}세트
                </span>
              </button>
              <button
                onClick={() => { setManageTab('grammar'); setEditingId(null); setEditingVocabId(null); }}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2.5 sm:py-3 rounded-xl font-extrabold text-[11px] sm:text-sm transition-all ${
                  manageTab === 'grammar'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-gray-600 hover:bg-white'
                }`}
              >
                <GraduationCap size={16} /> <span>영문법</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${manageTab === 'grammar' ? 'bg-indigo-700 text-white' : 'bg-gray-200 text-gray-600'}`}>
                  {grammarUnits.length}단원
                </span>
              </button>
            </div>

            {/* 4-A. 읽기 연습 관리 */}
            {manageTab === 'reading' && (
              <div>
                <div className={`bg-green-50 rounded-xl p-5 sm:p-6 mb-6 border-2 border-green-300 shadow-md ${isProcessingImage ? 'opacity-70 pointer-events-none' : ''}`}>
                  <div className="flex items-start gap-4 mb-4">
                    <div className="bg-green-500 text-white p-3 rounded-full shadow-md shrink-0">
                      <Camera size={28} />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-green-800">기기 내 사진 인식으로 읽기 문장 추가</h3>
                      <p className="text-green-700 text-xs sm:text-sm mt-1">
                        API 키 없이 이 기기에서 바로 영어 문장을 읽어 <strong className="bg-yellow-200 px-1 text-gray-900">새로운 읽기 페이지</strong>에 추가해 줍니다.
                      </p>
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    ref={cameraInputRef}
                    onChange={handleImageUpload}
                    className="hidden"
                    id="cameraCaptureInput"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    className="hidden"
                    id="cameraInput"
                  />
                  {isProcessingImage ? (
                    <div className="bg-white border border-green-300 rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-center gap-2 text-green-800 font-bold text-sm">
                        <Loader className="animate-spin" size={18} />
                        <span>{ocrProgress.status || '사진 분석 중...'} ({ocrProgress.progress}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-green-100 rounded-full overflow-hidden">
                        <div className="h-full bg-green-600 transition-all duration-300" style={{ width: `${ocrProgress.progress}%` }} />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <label
                        htmlFor="cameraCaptureInput"
                        className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-3.5 rounded-xl font-bold text-sm sm:text-base shadow-md cursor-pointer transition-all active:scale-95"
                      >
                        <Camera size={20} /> 카메라로 찍기
                      </label>
                      <label
                        htmlFor="cameraInput"
                        className="flex items-center justify-center gap-1.5 bg-white hover:bg-green-100 text-green-800 border-2 border-green-400 px-3 py-3.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap shadow-sm cursor-pointer transition-all active:scale-95"
                      >
                        <ImageIcon size={18} /> 갤러리 선택
                      </label>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 border-t border-gray-100 pt-5 gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-gray-800">읽기 {selectedPage}페이지 문장 관리</h2>
                    <p className="text-xs text-gray-500 mt-0.5">총 {filteredSentences.length}문장 (위 탭을 끌어다 순서를 바꿀 수 있어요)</p>
                  </div>
                  <div className="flex gap-2 items-center flex-wrap">
                    {sentences.length === 0 && (
                      <button
                        onClick={handleLoadExamples}
                        className="flex items-center gap-1 bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg font-bold shadow-sm text-xs sm:text-sm"
                      >
                        <RefreshCw size={14} /> 기본 예제 불러오기
                      </button>
                    )}
                    {!showConfirmDeletePage ? (
                      <button
                        onClick={() => setShowConfirmDeletePage(true)}
                        className="flex items-center gap-1 px-3 py-2 rounded-lg font-bold shadow-sm text-xs sm:text-sm bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
                      >
                        <Trash2 size={14} /> 페이지 삭제
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 bg-red-50 border border-red-200 p-1 rounded-lg">
                        <span className="text-red-600 text-xs font-bold px-2">{selectedPage}p 삭제할까요?</span>
                        <button onClick={() => handleDeletePage(selectedPage)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-md font-bold text-xs">네</button>
                        <button onClick={() => setShowConfirmDeletePage(false)} className="bg-gray-300 hover:bg-gray-400 text-gray-700 px-3 py-1 rounded-md font-bold text-xs">취소</button>
                      </div>
                    )}
                    <button
                      onClick={handleAddNew}
                      className="flex items-center gap-1 bg-green-500 hover:bg-green-600 text-white px-3 py-2 rounded-lg font-bold shadow-sm text-xs sm:text-sm"
                    >
                      <Plus size={14} /> 새 문장 쓰기
                    </button>
                  </div>
                </div>

                {editingId !== null && (
                  <div className="bg-green-50 border-2 border-green-300 rounded-xl p-4 sm:p-5 mb-5 shadow-inner space-y-3">
                    <h3 className="font-extrabold text-green-900 flex items-center gap-2 text-sm sm:text-base">
                      {editingId === 'new' ? <><Plus size={17} /> 새 읽기 문장 추가</> : <><Edit2 size={17} /> 읽기 문장 수정</>}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">페이지</label>
                        <input
                          type="number"
                          min="1"
                          value={editForm.page}
                          onChange={(e) => setEditForm({ ...editForm, page: e.target.value })}
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-400"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-bold text-gray-700 mb-1">영어 문장 *</label>
                        <input
                          type="text"
                          value={editForm.english}
                          onChange={(e) => setEditForm({ ...editForm, english: e.target.value })}
                          placeholder="예: The monkeys sing and sing."
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-400"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">한글 발음</label>
                        <input
                          type="text"
                          value={editForm.pronunciation}
                          onChange={(e) => setEditForm({ ...editForm, pronunciation: e.target.value })}
                          placeholder="예: (더 멍키즈 싱 앤 싱.)"
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">한글 해석</label>
                        <input
                          type="text"
                          value={editForm.korean}
                          onChange={(e) => setEditForm({ ...editForm, korean: e.target.value })}
                          placeholder="예: 원숭이들이 노래하고 또 노래해요."
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-green-400"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button onClick={() => setEditingId(null)} className="px-4 py-2 rounded-lg font-bold text-gray-600 bg-gray-200 hover:bg-gray-300 flex items-center gap-1 text-sm">
                        <X size={16} /> 취소
                      </button>
                      <button onClick={handleSave} className="px-4 py-2 rounded-lg font-bold text-white bg-blue-500 hover:bg-blue-600 flex items-center gap-1 text-sm shadow-sm">
                        <Save size={16} /> 저장
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
                  {filteredSentences.length === 0 && editingId === null && (
                    <div className="text-center py-10 bg-gray-50 rounded-xl border border-gray-200 border-dashed">
                      <p className="text-gray-500 font-bold">{selectedPage}페이지에 등록된 문장이 없습니다.</p>
                      <p className="text-gray-400 text-xs mt-1">위 사진 올리기 버튼이나 '새 문장 쓰기'를 눌러 추가해 보세요!</p>
                    </div>
                  )}
                  {filteredSentences.map((item) => (
                    <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg border border-gray-200 bg-gray-50 hover:bg-white transition-colors gap-3">
                      <div className="flex-1">
                        <p className="font-bold text-gray-800 text-sm sm:text-base">
                          <span className="bg-yellow-200 text-yellow-800 text-xs px-2 py-0.5 rounded-full mr-2">{item.page}p</span>
                          {item.english}
                        </p>
                        <div className="flex flex-wrap gap-2 mt-1 text-xs sm:text-sm text-gray-500 ml-8 sm:ml-10">
                          <span>{item.pronunciation}</span>
                          {item.pronunciation && item.korean && <span className="hidden sm:inline">|</span>}
                          <span>{item.korean}</span>
                        </div>
                      </div>
                      <div className="flex gap-2 self-end sm:self-auto shrink-0">
                        <button onClick={() => handleEdit(item)} className="p-2 text-green-600 bg-green-100 hover:bg-green-200 rounded-lg transition-colors flex items-center gap-1 text-xs sm:text-sm font-bold">
                          <Edit2 size={14} /> <span className="hidden sm:inline">수정</span>
                        </button>
                        <button onClick={() => handleDelete(item.id, item.firestoreId)} className="p-2 text-red-600 bg-red-100 hover:bg-red-200 rounded-lg transition-colors flex items-center gap-1 text-xs sm:text-sm font-bold">
                          <Trash2 size={14} /> <span className="hidden sm:inline">삭제</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4-B. 영단어·숙어 관리 */}
            {manageTab === 'vocab' && (
              <div className="space-y-6">
                <div className="bg-amber-50/70 rounded-xl p-4 border border-amber-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-amber-900 flex items-center gap-1.5">
                      <Layers size={16} /> 단어장 세트 선택
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {!vocabUnits.includes(DEFAULT_VOCAB_UNIT) && (
                        <button
                          onClick={handleRestoreDefaultVocab}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold shadow-sm"
                        >
                          <RefreshCw size={13} /> 기본 단어장(60개) 복구
                        </button>
                      )}
                      <button
                        onClick={() => setShowNewUnitForm(prev => !prev)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold shadow-sm"
                      >
                        <Plus size={13} /> 새 단어장 만들기
                      </button>
                    </div>
                  </div>

                  {showNewUnitForm && (
                    <div className="flex flex-col sm:flex-row gap-2 bg-white p-3 rounded-xl border border-amber-300">
                      <input
                        type="text"
                        value={newUnitName}
                        onChange={(e) => setNewUnitName(e.target.value)}
                        placeholder="새 단어장 이름 (예: TRAVEL BLAZER Unit 1-2)"
                        className="flex-1 p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                      />
                      <div className="flex gap-1.5">
                        <button onClick={handleCreateEmptyUnit} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold">만들기</button>
                        <button onClick={() => { setShowNewUnitForm(false); setNewUnitName(''); }} className="px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg text-xs font-bold">취소</button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {vocabUnits.length === 0 ? (
                      <span className="text-xs font-bold text-gray-500 py-1">아직 단어장이 없습니다. 아래에서 사진을 올리거나 새 단어장을 만들어 주세요.</span>
                    ) : (
                      vocabUnits.map(unitName => {
                        const cnt = vocabWords.filter(w => (w.unit || DEFAULT_VOCAB_UNIT) === unitName).length;
                        const active = activeUnitName === unitName;
                        return (
                          <button
                            key={unitName}
                            onClick={() => handleSelectVocabUnit(unitName)}
                            className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold border transition-all ${
                              active
                                ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                                : 'bg-white text-gray-700 border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {unitName} ({cnt}개)
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* AI 사진 인식 단어 추가 */}
                <div className={`bg-amber-50 rounded-xl p-5 sm:p-6 border-2 border-amber-300 shadow-md ${isProcessingVocabImage ? 'opacity-70 pointer-events-none' : ''}`}>
                  <div className="flex items-start gap-4 mb-4">
                    <div className="bg-amber-500 text-white p-3 rounded-full shadow-md shrink-0">
                      <Camera size={28} />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-amber-900">AI 사진 인식으로 영단어·숙어 추가</h3>
                      <p className="text-amber-800 text-xs sm:text-sm mt-1">
                        단어장·숙어 시험지 사진을 올리면 AI가 <strong className="bg-yellow-200 px-1 text-gray-900">단어·뜻·영영풀이·초등 예문·발음·해석·숙어 팁</strong>까지 자동으로 만들어 저장해 줍니다.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/90 rounded-xl p-3.5 border border-amber-200 space-y-3 mb-4">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setVocabUploadTarget('new')}
                        className={`px-3 py-1.5 rounded-lg font-bold border ${vocabUploadTarget === 'new' ? 'bg-amber-500 text-white border-amber-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-amber-50'}`}
                      >
                        새 단어장으로 만들기
                      </button>
                      <button
                        type="button"
                        disabled={!activeUnitName}
                        onClick={() => setVocabUploadTarget('current')}
                        className={`px-3 py-1.5 rounded-lg font-bold border ${vocabUploadTarget === 'current' ? 'bg-amber-500 text-white border-amber-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-amber-50 disabled:opacity-40'}`}
                      >
                        현재 단어장({activeUnitName || '없음'})에 이어서 추가
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {vocabUploadTarget === 'new' && (
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-gray-600 mb-1">새 단어장 이름 (비우면 자동 생성)</label>
                          <input
                            type="text"
                            value={vocabUploadUnitName}
                            onChange={(e) => setVocabUploadUnitName(e.target.value)}
                            placeholder="예: TRAVEL BLAZER 1A unit1-2"
                            className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                          />
                        </div>
                      )}
                      <div className={vocabUploadTarget === 'new' ? '' : 'sm:col-span-3'}>
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">시험 날짜 표시 (선택)</label>
                        <input
                          type="text"
                          value={vocabUploadDate}
                          onChange={(e) => setVocabUploadDate(e.target.value)}
                          placeholder="예: 5/1"
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>
                    </div>
                  </div>

                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    ref={vocabCameraInputRef}
                    onChange={handleVocabImageUpload}
                    className="hidden"
                    id="vocabCameraCaptureInput"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    ref={vocabFileInputRef}
                    onChange={handleVocabImageUpload}
                    className="hidden"
                    id="vocabCameraInput"
                  />
                  {isProcessingVocabImage ? (
                    <div className="bg-white border border-amber-300 rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-center gap-2 text-amber-800 font-bold text-sm">
                        <Loader className="animate-spin" size={18} />
                        <span>{ocrProgress.status || '단어장 분석 중...'} ({ocrProgress.progress}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-amber-100 rounded-full overflow-hidden">
                        <div className="h-full bg-amber-600 transition-all duration-300" style={{ width: `${ocrProgress.progress}%` }} />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <label
                        htmlFor="vocabCameraCaptureInput"
                        className="flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-4 py-3.5 rounded-xl font-bold text-sm sm:text-base shadow-md cursor-pointer transition-all active:scale-95"
                      >
                        <Camera size={20} /> 카메라로 찍기
                      </label>
                      <label
                        htmlFor="vocabCameraInput"
                        className="flex items-center justify-center gap-1.5 bg-white hover:bg-amber-100 text-amber-800 border-2 border-amber-400 px-3 py-3.5 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap shadow-sm cursor-pointer transition-all active:scale-95"
                      >
                        <ImageIcon size={18} /> 갤러리 선택
                      </label>
                    </div>
                  )}
                </div>

                {activeUnitName && (
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-t border-gray-100 pt-5 gap-3">
                    <div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-gray-800">{activeUnitName}</h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        총 {activeUnitWords.length}개 · 핵심 숙어 {activeUnitIdiomCount}개
                      </p>
                    </div>
                    <div className="flex gap-2 items-center flex-wrap">
                      {!showConfirmDeleteUnit ? (
                        <button
                          onClick={() => setShowConfirmDeleteUnit(true)}
                          className="flex items-center gap-1 px-3 py-2 rounded-lg font-bold shadow-sm text-xs sm:text-sm bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
                        >
                          <Trash2 size={15} /> 단어장 삭제
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 bg-red-50 border border-red-200 p-1 rounded-lg">
                          <span className="text-red-600 text-xs font-bold px-2">정말 삭제할까요?</span>
                          <button onClick={() => handleDeleteVocabUnit(activeUnitName)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-md font-bold text-xs">네</button>
                          <button onClick={() => setShowConfirmDeleteUnit(false)} className="bg-gray-300 hover:bg-gray-400 text-gray-700 px-3 py-1 rounded-md font-bold text-xs">취소</button>
                        </div>
                      )}
                      <button
                        onClick={handleAddNewVocab}
                        className="flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-white px-3 py-2 rounded-lg font-bold shadow-sm text-xs sm:text-sm"
                      >
                        <Plus size={15} /> 새 단어 쓰기
                      </button>
                    </div>
                  </div>
                )}

                {editingVocabId !== null && (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 sm:p-5 shadow-inner space-y-3">
                    <h3 className="font-extrabold text-amber-900 flex items-center gap-2 text-sm sm:text-base">
                      {editingVocabId === 'new' ? <><Plus size={17} /> 새 단어·숙어 추가</> : <><Edit2 size={17} /> 단어·숙어 수정</>}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1">단어장 이름</label>
                        <input
                          type="text"
                          value={vocabEditForm.unit}
                          onChange={(e) => setVocabEditForm({ ...vocabEditForm, unit: e.target.value })}
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">시험 날짜</label>
                        <input
                          type="text"
                          value={vocabEditForm.testDate}
                          onChange={(e) => setVocabEditForm({ ...vocabEditForm, testDate: e.target.value })}
                          placeholder="예: 4/29"
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">영어 단어 / 숙어 *</label>
                        <input
                          type="text"
                          value={vocabEditForm.word}
                          onChange={(e) => setVocabEditForm({ ...vocabEditForm, word: e.target.value })}
                          placeholder="예: good at"
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">한글 뜻 *</label>
                        <input
                          type="text"
                          value={vocabEditForm.meaning}
                          onChange={(e) => setVocabEditForm({ ...vocabEditForm, meaning: e.target.value })}
                          placeholder="예: ~을 잘하다"
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-800 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-lg cursor-pointer">
                        <input
                          type="checkbox"
                          checked={vocabEditForm.isIdiom}
                          onChange={(e) => setVocabEditForm({ ...vocabEditForm, isIdiom: e.target.checked })}
                          className="rounded accent-purple-600"
                        />
                        핵심 숙어 (★) 표시
                      </label>
                      <input
                        type="text"
                        value={vocabEditForm.engMeaning}
                        onChange={(e) => setVocabEditForm({ ...vocabEditForm, engMeaning: e.target.value })}
                        placeholder="영영 풀이 (선택)"
                        className="flex-1 min-w-[180px] p-2 border border-gray-300 rounded-lg text-xs sm:text-sm outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">예문 (초등 영어 문장)</label>
                      <input
                        type="text"
                        value={vocabEditForm.sentence}
                        onChange={(e) => setVocabEditForm({ ...vocabEditForm, sentence: e.target.value })}
                        placeholder="예: I am good at drawing."
                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">예문 한글 발음 (선택)</label>
                        <input
                          type="text"
                          value={vocabEditForm.pronunciation}
                          onChange={(e) => setVocabEditForm({ ...vocabEditForm, pronunciation: e.target.value })}
                          placeholder="예: (아이 엠 굿 앳 드로잉.)"
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">예문 한글 해석 (선택)</label>
                        <input
                          type="text"
                          value={vocabEditForm.korean}
                          onChange={(e) => setVocabEditForm({ ...vocabEditForm, korean: e.target.value })}
                          placeholder="예: 나는 그림 그리기를 잘해요."
                          className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">표현 / 숙어 팁 (선택)</label>
                      <input
                        type="text"
                        value={vocabEditForm.idiomTip}
                        onChange={(e) => setVocabEditForm({ ...vocabEditForm, idiomTip: e.target.value })}
                        placeholder="예: be good at ~ : ~을 잘하다"
                        className="w-full p-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        onClick={() => setEditingVocabId(null)}
                        className="px-4 py-2 rounded-lg font-bold text-gray-600 bg-gray-200 hover:bg-gray-300 flex items-center gap-1 text-sm"
                      >
                        <X size={16} /> 취소
                      </button>
                      <button
                        onClick={handleSaveVocabWord}
                        className="px-4 py-2 rounded-lg font-bold text-white bg-blue-500 hover:bg-blue-600 shadow-sm flex items-center gap-1 text-sm"
                      >
                        <Save size={16} /> 저장
                      </button>
                    </div>
                  </div>
                )}

                {activeUnitName && (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {activeUnitWords.length === 0 && editingVocabId === null && (
                      <div className="text-center py-10 bg-gray-50 rounded-xl border border-gray-200 border-dashed">
                        <p className="text-gray-500 font-bold">'{activeUnitName}'에 등록된 단어가 없습니다.</p>
                        <p className="text-gray-400 text-xs mt-2">위 사진 올리기 버튼으로 자동 등록하거나 '새 단어 쓰기'를 눌러 보세요!</p>
                      </div>
                    )}
                    {activeUnitWords.map((item, idx) => (
                      <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-gray-200 bg-gray-50 hover:bg-white transition-colors gap-3">
                        <div className="flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="bg-amber-200 text-amber-900 text-xs font-extrabold px-2 py-0.5 rounded-full">
                              {idx + 1}
                            </span>
                            <span className="font-extrabold text-gray-900 text-sm sm:text-base">
                              {item.isIdiom ? `★ ${item.word}` : item.word}
                            </span>
                            <span className="font-bold text-xs sm:text-sm text-blue-700">{item.meaning}</span>
                            {item.testDate && (
                              <span className="text-[11px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full font-bold">
                                {item.testDate}
                              </span>
                            )}
                            {item.isIdiom && (
                              <span className="text-[11px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold">
                                숙어
                              </span>
                            )}
                          </div>
                          {item.sentence && (
                            <p className="text-xs sm:text-sm font-bold text-gray-800 ml-7">
                              {renderHighlightedSentence(item.sentence, item.word)}
                            </p>
                          )}
                          {(item.pronunciation || item.korean) && (
                            <p className="text-xs text-gray-500 ml-7">
                              {[item.pronunciation, item.korean].filter(Boolean).join(' | ')}
                            </p>
                          )}
                          {item.idiomTip && (
                            <p className="text-[11px] font-bold text-purple-700 ml-7">💡 {item.idiomTip}</p>
                          )}
                        </div>
                        <div className="flex gap-2 self-end sm:self-auto shrink-0">
                          <button
                            onClick={() => handleEditVocab(item)}
                            className="p-2 text-amber-700 bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors flex items-center gap-1 text-xs sm:text-sm font-bold"
                          >
                            <Edit2 size={14} /> <span className="hidden sm:inline">수정</span>
                          </button>
                          <button
                            onClick={() => handleDeleteVocabWord(item)}
                            className="p-2 text-red-600 bg-red-100 hover:bg-red-200 rounded-lg transition-colors flex items-center gap-1 text-xs sm:text-sm font-bold"
                          >
                            <Trash2 size={14} /> <span className="hidden sm:inline">삭제</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4-C. 영문법 관리 + 정답 페이지 비밀번호 설정 */}
            {manageTab === 'grammar' && (
              <div className="space-y-6">
                {/* 정답 비밀번호 보안 설정 카드 */}
                <div className="bg-slate-50 rounded-xl p-4 sm:p-5 border-2 border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`p-2.5 rounded-xl text-white shrink-0 ${answerLockConfig ? 'bg-emerald-600' : 'bg-amber-500'}`}>
                      {answerLockConfig ? <ShieldCheck size={22} /> : <Lock size={22} />}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-gray-900 text-sm sm:text-base">
                        정답 페이지 비밀번호 관리
                      </h3>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {answerLockConfig
                          ? '현재 정답 페이지가 비밀번호로 보호되고 있습니다. 변경 시 기존 비밀번호가 필요하며, 분실 시 보안 질문/복구 코드로 재설정할 수 있습니다.'
                          : '아직 비밀번호가 설정되지 않았습니다. 설정하면 영문법 정답·해설과 시험지 정답지를 보호할 수 있습니다.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {!answerLockConfig ? (
                      <button
                        onClick={() => openLockModal('setup')}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold shadow-sm flex items-center gap-1.5"
                      >
                        <KeyRound size={15} /> 비밀번호 설정하기
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => openLockModal('change')}
                          className="bg-amber-500 hover:bg-amber-600 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold shadow-sm flex items-center gap-1"
                        >
                          <KeyRound size={14} /> 비밀번호 변경
                        </button>
                        <button
                          onClick={() => openLockModal('recover')}
                          className="bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1"
                        >
                          <HelpCircle size={14} /> 분실 복구
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* AI 사진 인식으로 영문법 책 등록 */}
                <div className={`bg-indigo-50 rounded-xl p-5 sm:p-6 border-2 border-indigo-300 shadow-sm ${isProcessingGrammarImage ? 'opacity-70 pointer-events-none' : ''}`}>
                  <div className="flex items-start gap-4 mb-4">
                    <div className="bg-indigo-600 text-white p-3 rounded-full shadow-md shrink-0">
                      <Camera size={26} />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-indigo-900">기기 내 사진 인식으로 영문법 책 등록</h3>
                      <p className="text-indigo-800 text-xs sm:text-sm mt-1">
                        API 키 없이 이 기기에서 바로 영문법 책(개념·예문·문제·정답 페이지) 글자를 읽어 자동 정리해 줍니다. (외부 전송 없음)
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <div className="flex gap-2 bg-white p-1.5 rounded-xl border border-indigo-200">
                      <button
                        type="button"
                        onClick={() => setGrammarUploadTarget('new')}
                        className={`flex-1 py-2 rounded-lg text-xs font-extrabold ${grammarUploadTarget === 'new' ? 'bg-indigo-600 text-white' : 'text-gray-600'}`}
                      >
                        새 단원으로 추가
                      </button>
                      <button
                        type="button"
                        onClick={() => setGrammarUploadTarget('current')}
                        disabled={!activeGrammarUnit}
                        className={`flex-1 py-2 rounded-lg text-xs font-extrabold ${grammarUploadTarget === 'current' ? 'bg-indigo-600 text-white' : 'text-gray-600 disabled:opacity-40'}`}
                      >
                        현재 단원에 합치기
                      </button>
                    </div>
                    {grammarUploadTarget === 'new' ? (
                      <input
                        type="text"
                        value={grammarUploadUnitName}
                        onChange={(e) => setGrammarUploadUnitName(e.target.value)}
                        placeholder="단원 이름 (비워두면 AI가 자동 작성)"
                        className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs sm:text-sm font-bold"
                      />
                    ) : (
                      <div className="flex items-center px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-indigo-800 truncate">
                        대상: {activeGrammarUnit?.unit || '없음'}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={grammarSyncVocab}
                        onChange={(e) => setGrammarSyncVocab(e.target.checked)}
                        className="accent-amber-600"
                      />
                      영단어·숙어 탭에도 Words 자동 추가
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-green-900 bg-green-50 px-3 py-1.5 rounded-lg border border-green-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={grammarSyncReading}
                        onChange={(e) => setGrammarSyncReading(e.target.checked)}
                        className="accent-green-600"
                      />
                      읽기 연습 탭에도 예문 자동 추가
                    </label>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs font-bold text-indigo-900 bg-white/80 px-3 py-2 rounded-lg border border-indigo-200 mb-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={grammarUploadAsAnswerPage}
                      onChange={(e) => setGrammarUploadAsAnswerPage(e.target.checked)}
                      className="accent-indigo-600"
                    />
                    정답/해설 페이지로 등록 (비밀번호로 잠긴 정답 영역에 저장)
                  </label>

                  <input
                    ref={grammarCameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleGrammarImageUpload}
                    className="hidden"
                  />
                  <input
                    ref={grammarFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGrammarImageUpload}
                    className="hidden"
                  />
                  {isProcessingGrammarImage ? (
                    <div className="bg-white border border-indigo-300 rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-center gap-2 text-indigo-800 font-bold text-sm">
                        <Loader className="animate-spin" size={18} />
                        <span>{ocrProgress.status || '영문법 사진 분석 중...'} ({ocrProgress.progress}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-indigo-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 transition-all duration-300" style={{ width: `${ocrProgress.progress}%` }} />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => grammarCameraInputRef.current?.click()}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 px-3 rounded-xl font-extrabold text-sm shadow flex items-center justify-center gap-2 transition-all active:scale-95"
                      >
                        <Camera size={19} /> 카메라로 찍기
                      </button>
                      <button
                        type="button"
                        onClick={() => grammarFileInputRef.current?.click()}
                        className="bg-white hover:bg-indigo-100 text-indigo-800 border-2 border-indigo-400 py-3.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm whitespace-nowrap shadow-sm flex items-center justify-center gap-1.5 transition-all active:scale-95"
                      >
                        <ImageIcon size={18} /> 갤러리 선택
                      </button>
                    </div>
                  )}
                </div>

                {/* 단원 목록 & 선택 */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-extrabold text-gray-800 text-sm">등록된 영문법 단원 ({grammarUnits.length}개)</h4>
                    <button
                      type="button"
                      onClick={handleLoadChapter1Data}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-extrabold shadow-sm"
                    >
                      <BookOpen size={14} /> CH1 명사와 관사 (8장 정리본) 불러오기
                    </button>
                  </div>
                  <div className="space-y-2">
                    {grammarUnits.map(u => (
                      <div
                        key={u.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border ${
                          activeGrammarUnit?.id === u.id ? 'bg-indigo-50 border-indigo-400' : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedGrammarUnitId(u.id)}
                          className="text-left flex-1"
                        >
                          <p className="font-extrabold text-gray-900 text-sm">{u.unit}</p>
                          <p className="text-xs text-gray-500">
                            규칙 {(u.rules || []).length}개 · 문제 {(u.questions || []).length}개 {u.answerNotes ? '· 정답 메모 포함' : ''}
                          </p>
                        </button>
                        <div className="flex gap-1.5 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGrammarUnitId(u.id);
                              setGrammarUnitForm({
                                unit: u.unit || '',
                                topic: u.topic || '',
                                summary: u.summary || '',
                                answerNotes: u.answerNotes || ''
                              });
                            }}
                            className="p-2 bg-amber-100 text-amber-700 hover:bg-amber-200 rounded-lg text-xs font-bold flex items-center gap-1"
                          >
                            <Edit2 size={14} /> 수정
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGrammarUnit(u.id)}
                            className="p-2 bg-red-100 text-red-600 hover:bg-red-200 rounded-lg text-xs font-bold flex items-center gap-1"
                          >
                            <Trash2 size={14} /> 삭제
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 단원 수동 추가 / 수정 */}
                <form onSubmit={handleCreateOrUpdateGrammarUnit} className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
                      <Plus size={16} /> {editingGrammarUnitId ? '영문법 단원 수정' : '새 영문법 단원 수동 추가'}
                    </h4>
                    {editingGrammarUnitId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGrammarUnitId(null);
                          setGrammarUnitForm({ unit: '', topic: '', summary: '', answerNotes: '' });
                        }}
                        className="text-xs text-gray-500 hover:underline font-bold"
                      >
                        수정 취소
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={grammarUnitForm.unit}
                      onChange={(e) => setGrammarUnitForm(prev => ({ ...prev, unit: e.target.value }))}
                      placeholder="단원명 (예: Unit 2. 일반동사)"
                      className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs sm:text-sm font-bold"
                    />
                    <input
                      type="text"
                      value={grammarUnitForm.topic}
                      onChange={(e) => setGrammarUnitForm(prev => ({ ...prev, topic: e.target.value }))}
                      placeholder="핵심 주제 (예: 현재형 동사 쓰기)"
                      className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs sm:text-sm font-bold"
                    />
                  </div>
                  <input
                    type="text"
                    value={grammarUnitForm.summary}
                    onChange={(e) => setGrammarUnitForm(prev => ({ ...prev, summary: e.target.value }))}
                    placeholder="한 줄 요약 설명"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs sm:text-sm"
                  />
                  <textarea
                    value={grammarUnitForm.answerNotes}
                    onChange={(e) => setGrammarUnitForm(prev => ({ ...prev, answerNotes: e.target.value }))}
                    placeholder="정답 페이지 메모 (비밀번호 잠금 해제 시에만 보임)"
                    rows={2}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs sm:text-sm"
                  />
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-xs sm:text-sm font-extrabold flex items-center gap-1.5"
                  >
                    <Save size={15} /> {editingGrammarUnitId ? '수정 저장' : '단원 추가'}
                  </button>
                </form>

                {/* 선택한 단원의 규칙 & 문제 추가/관리 */}
                {activeGrammarUnit && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* 문법 규칙 추가 */}
                    <div className="bg-indigo-50/50 border border-indigo-200 rounded-xl p-4 space-y-3">
                      <h4 className="font-extrabold text-indigo-900 text-sm">
                        &lsquo;{activeGrammarUnit.unit}&rsquo; 문법 규칙 추가
                      </h4>
                      <form onSubmit={handleAddGrammarRule} className="space-y-2">
                        <input
                          type="text"
                          value={newGrammarRule.title}
                          onChange={(e) => setNewGrammarRule(p => ({ ...p, title: e.target.value }))}
                          placeholder="규칙 제목 (예: He / She + 동사s)"
                          className="w-full px-3 py-2 rounded-lg border border-indigo-200 bg-white text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={newGrammarRule.rule}
                          onChange={(e) => setNewGrammarRule(p => ({ ...p, rule: e.target.value }))}
                          placeholder="쉬운 설명"
                          className="w-full px-3 py-2 rounded-lg border border-indigo-200 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={newGrammarRule.example}
                          onChange={(e) => setNewGrammarRule(p => ({ ...p, example: e.target.value }))}
                          placeholder="영어 예문 (선택)"
                          className="w-full px-3 py-2 rounded-lg border border-indigo-200 bg-white text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={newGrammarRule.pronunciation}
                            onChange={(e) => setNewGrammarRule(p => ({ ...p, pronunciation: e.target.value }))}
                            placeholder="한글 발음 (선택)"
                            className="px-3 py-2 rounded-lg border border-indigo-200 bg-white text-xs"
                          />
                          <input
                            type="text"
                            value={newGrammarRule.korean}
                            onChange={(e) => setNewGrammarRule(p => ({ ...p, korean: e.target.value }))}
                            placeholder="한글 해석 (선택)"
                            className="px-3 py-2 rounded-lg border border-indigo-200 bg-white text-xs"
                          />
                        </div>
                        <button
                          type="submit"
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg text-xs font-extrabold"
                        >
                          규칙 추가하기
                        </button>
                      </form>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {(activeGrammarUnit.rules || []).map((r, i) => (
                          <div key={i} className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-indigo-100 text-xs">
                            <span className="font-bold text-gray-800 truncate">{r.title}</span>
                            <button type="button" onClick={() => handleDeleteGrammarRule(i)} className="text-red-500 hover:text-red-700 shrink-0">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 연습문제 추가 */}
                    <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 space-y-3">
                      <h4 className="font-extrabold text-emerald-900 text-sm">
                        &lsquo;{activeGrammarUnit.unit}&rsquo; 연습문제 추가
                      </h4>
                      <form onSubmit={handleAddGrammarQuestion} className="space-y-2">
                        <input
                          type="text"
                          value={newGrammarQuestion.question}
                          onChange={(e) => setNewGrammarQuestion(p => ({ ...p, question: e.target.value }))}
                          placeholder="문제 내용"
                          className="w-full px-3 py-2 rounded-lg border border-emerald-200 bg-white text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={newGrammarQuestion.optionsText}
                          onChange={(e) => setNewGrammarQuestion(p => ({ ...p, optionsText: e.target.value }))}
                          placeholder="객관식 보기 (쉼표로 구분, 비우면 주관식)"
                          className="w-full px-3 py-2 rounded-lg border border-emerald-200 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={newGrammarQuestion.answer}
                          onChange={(e) => setNewGrammarQuestion(p => ({ ...p, answer: e.target.value }))}
                          placeholder="정답 (비밀번호로 보호됨)"
                          className="w-full px-3 py-2 rounded-lg border border-emerald-200 bg-white text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={newGrammarQuestion.explanation}
                          onChange={(e) => setNewGrammarQuestion(p => ({ ...p, explanation: e.target.value }))}
                          placeholder="해설 (선택, 비밀번호로 보호됨)"
                          className="w-full px-3 py-2 rounded-lg border border-emerald-200 bg-white text-xs"
                        />
                        <button
                          type="submit"
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-xs font-extrabold"
                        >
                          문제 추가하기
                        </button>
                      </form>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto">
                        {(activeGrammarUnit.questions || []).map((q, i) => (
                          <div key={q.id} className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-emerald-100 text-xs">
                            <span className="font-bold text-gray-800 truncate">Q{i + 1}. {q.question}</span>
                            <button type="button" onClick={() => handleDeleteGrammarQuestion(q.id)} className="text-red-500 hover:text-red-700 shrink-0">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <footer className="mt-8 pb-4 text-center text-xs font-semibold text-gray-700 select-none print-hidden">
          Kiddo English · v{APP_VERSION} (build {BUILD_NUMBER})
        </footer>
      </div>

      {/* --- 단원 삭제 확인 팝업 모달 --- */}
      {deleteConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 print-hidden">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-5 sm:p-6 space-y-4 border border-red-200">
            <div className="flex items-start gap-3">
              <div className="bg-red-100 text-red-600 p-2.5 rounded-xl shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-extrabold text-gray-900">단원 삭제 확인</h3>
                <p className="text-xs sm:text-sm text-gray-600 mt-1 break-words">
                  <strong className="text-red-700">&lsquo;{deleteConfirmModal.label}&rsquo;</strong> 단원을 정말 삭제하시겠어요?
                </p>
                <p className="text-[11px] text-gray-400 mt-1">삭제한 내용은 되돌릴 수 없습니다.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeleteConfirmModal(null)}
                className="py-2.5 rounded-xl font-bold text-sm bg-gray-100 hover:bg-gray-200 text-gray-700"
              >
                취소
              </button>
              <button
                type="button"
                onClick={confirmDeleteAction}
                className="py-2.5 rounded-xl font-extrabold text-sm bg-red-600 hover:bg-red-700 text-white shadow"
              >
                삭제 확인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- 정답 페이지 비밀번호 잠금 / 설정 / 변경 / 분실 복구 모달 --- */}
      {lockModalMode && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 print-hidden">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-5 sm:p-6 space-y-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                {lockModalMode === 'unlock' && <><Lock className="text-emerald-600" size={20} /> 정답 페이지 비밀번호 입력</>}
                {lockModalMode === 'setup' && <><ShieldCheck className="text-indigo-600" size={20} /> 정답 비밀번호 처음 설정</>}
                {lockModalMode === 'change' && <><KeyRound className="text-amber-600" size={20} /> 정답 비밀번호 변경</>}
                {lockModalMode === 'recover' && <><HelpCircle className="text-rose-600" size={20} /> 비밀번호 분실 복구</>}
                {lockModalMode === 'emergency' && <><AlertTriangle className="text-red-600" size={20} /> 보호자 비상 초기화</>}
                {lockModalMode === 'show_code' && <><CheckCircle2 className="text-emerald-600" size={20} /> 복구 코드를 저장해 주세요!</>}
              </h3>
              <button onClick={closeLockModal} className="text-gray-400 hover:text-gray-700 p-1">
                <X size={20} />
              </button>
            </div>

            {lockError && (
              <div className="bg-red-50 border border-red-300 text-red-700 text-xs font-bold px-3 py-2 rounded-lg">
                {lockError}
              </div>
            )}

            {/* 1. 잠금 해제 */}
            {lockModalMode === 'unlock' && (
              <form onSubmit={handleUnlockSubmit} className="space-y-3">
                <p className="text-xs text-gray-600">정답 페이지와 해설을 보려면 설정한 비밀번호를 입력하세요.</p>
                <input
                  type="password"
                  value={lockUnlockInput}
                  onChange={(e) => { setLockUnlockInput(e.target.value); setLockError(''); }}
                  placeholder="비밀번호 입력"
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm font-bold focus:ring-2 focus:ring-emerald-400 outline-none"
                />
                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-extrabold text-sm shadow"
                >
                  잠금 해제하기
                </button>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => openLockModal('recover')}
                    className="text-indigo-600 hover:underline font-bold"
                  >
                    비밀번호를 잊으셨나요?
                  </button>
                  <button
                    type="button"
                    onClick={() => openLockModal('change')}
                    className="text-gray-500 hover:underline font-bold"
                  >
                    비밀번호 변경
                  </button>
                </div>
              </form>
            )}

            {/* 2. 최초 설정 */}
            {lockModalMode === 'setup' && (
              <form onSubmit={handleSetupSubmit} className="space-y-3">
                <p className="text-xs text-gray-600">
                  정답 페이지를 보호할 비밀번호를 처음 설정합니다. 비밀번호 분실 대비용 보안 질문도 함께 저장됩니다.
                </p>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">새 비밀번호 (4자리 이상)</label>
                  <input
                    type="password"
                    value={lockNewPw}
                    onChange={(e) => setLockNewPw(e.target.value)}
                    placeholder="예: 1234"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">비밀번호 확인</label>
                  <input
                    type="password"
                    value={lockNewPwConfirm}
                    onChange={(e) => setLockNewPwConfirm(e.target.value)}
                    placeholder="비밀번호 다시 입력"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">분실 복구용 보안 질문</label>
                  <select
                    value={lockQuestion}
                    onChange={(e) => setLockQuestion(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold bg-white"
                  >
                    {SECURITY_QUESTION_PRESETS.map(q => (
                      <option key={q} value={q}>{q}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">보안 질문 답변</label>
                  <input
                    type="text"
                    value={lockAnswer}
                    onChange={(e) => setLockAnswer(e.target.value)}
                    placeholder="복구할 때 입력할 답변"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm font-bold"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-extrabold text-sm shadow"
                >
                  비밀번호 설정 완료
                </button>
              </form>
            )}

            {/* 3. 비밀번호 변경 (예전 비밀번호 필수) */}
            {lockModalMode === 'change' && (
              <form onSubmit={handleChangeSubmit} className="space-y-3">
                <p className="text-xs text-gray-600">
                  비밀번호를 바꾸려면 먼저 <strong>현재(예전) 비밀번호</strong>를 입력해야 합니다.
                </p>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">현재 비밀번호</label>
                  <input
                    type="password"
                    value={lockCurrentPw}
                    onChange={(e) => setLockCurrentPw(e.target.value)}
                    placeholder="기존 비밀번호 입력"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">새 비밀번호 (4자리 이상)</label>
                  <input
                    type="password"
                    value={lockNewPw}
                    onChange={(e) => setLockNewPw(e.target.value)}
                    placeholder="새 비밀번호"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">새 비밀번호 확인</label>
                  <input
                    type="password"
                    value={lockNewPwConfirm}
                    onChange={(e) => setLockNewPwConfirm(e.target.value)}
                    placeholder="새 비밀번호 다시 입력"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">보안 질문 답변 변경 (선택)</label>
                  <input
                    type="text"
                    value={lockAnswer}
                    onChange={(e) => setLockAnswer(e.target.value)}
                    placeholder="비워두면 기존 답변 유지"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white py-2.5 rounded-xl font-extrabold text-sm shadow"
                >
                  비밀번호 변경하기
                </button>
                <button
                  type="button"
                  onClick={() => openLockModal('recover')}
                  className="w-full text-xs text-indigo-600 hover:underline font-bold"
                >
                  기존 비밀번호를 잊으셨나요? 복구하기
                </button>
              </form>
            )}

            {/* 4. 비밀번호 분실 복구 */}
            {lockModalMode === 'recover' && (
              <form onSubmit={handleRecoverSubmit} className="space-y-3">
                <p className="text-xs text-gray-600">
                  <strong>보안 질문 답변</strong> 또는 최초 발급받은 <strong>복구 코드</strong> 중 하나만 입력하면 새 비밀번호로 바꿀 수 있습니다.
                </p>
                <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 space-y-1.5">
                  <p className="text-[11px] font-bold text-indigo-700">질문: {answerLockConfig?.question}</p>
                  <input
                    type="text"
                    value={lockAnswer}
                    onChange={(e) => setLockAnswer(e.target.value)}
                    placeholder="보안 질문 답변 입력"
                    className="w-full px-3 py-2 rounded-lg border border-indigo-200 bg-white text-sm font-bold"
                  />
                </div>
                <div className="text-center text-[11px] font-bold text-gray-400">또는</div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">복구 코드 (예: K7M-9P2)</label>
                  <input
                    type="text"
                    value={lockRecoveryInput}
                    onChange={(e) => setLockRecoveryInput(e.target.value)}
                    placeholder="발급받은 6자리 복구 코드"
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-300 text-sm font-bold uppercase"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="password"
                    value={lockNewPw}
                    onChange={(e) => setLockNewPw(e.target.value)}
                    placeholder="새 비밀번호"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm font-bold"
                    required
                  />
                  <input
                    type="password"
                    value={lockNewPwConfirm}
                    onChange={(e) => setLockNewPwConfirm(e.target.value)}
                    placeholder="비밀번호 확인"
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm font-bold"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded-xl font-extrabold text-sm shadow"
                >
                  새 비밀번호로 재설정
                </button>
                <button
                  type="button"
                  onClick={() => openLockModal('emergency')}
                  className="w-full text-[11px] text-gray-500 hover:text-red-600 hover:underline font-bold"
                >
                  질문과 복구 코드를 모두 잊었어요 (보호자 비상 초기화)
                </button>
              </form>
            )}

            {/* 5. 비상 초기화 */}
            {lockModalMode === 'emergency' && (
              <form onSubmit={handleEmergencyResetSubmit} className="space-y-3">
                <p className="text-xs text-gray-600">
                  학습 데이터(읽기·단어·영문법)는 그대로 유지되고, <strong>정답 비밀번호 잠금만 초기화</strong>됩니다.
                </p>
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 space-y-2">
                  <label className="block text-xs font-bold text-red-800">
                    보호자 확인: {emergencyMath.a} + {emergencyMath.b} = ?
                  </label>
                  <input
                    type="number"
                    value={emergencyMathInput}
                    onChange={(e) => setEmergencyMathInput(e.target.value)}
                    placeholder="계산 결과 입력"
                    className="w-full px-3 py-2 rounded-lg border border-red-200 bg-white text-sm font-bold"
                    required
                  />
                  <label className="block text-xs font-bold text-red-800 pt-1">
                    확인 문구 <code>정답잠금초기화</code> 입력
                  </label>
                  <input
                    type="text"
                    value={emergencyPhraseInput}
                    onChange={(e) => setEmergencyPhraseInput(e.target.value)}
                    placeholder="정답잠금초기화"
                    className="w-full px-3 py-2 rounded-lg border border-red-200 bg-white text-sm font-bold"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-xl font-extrabold text-sm shadow"
                >
                  비밀번호 잠금 초기화
                </button>
              </form>
            )}

            {/* 6. 복구 코드 안내 */}
            {lockModalMode === 'show_code' && (
              <div className="space-y-3 text-center">
                <p className="text-xs text-gray-600">
                  비밀번호를 잊었을 때 사용할 <strong>1회용 복구 코드</strong>입니다. 메모나 사진으로 안전하게 보관해 주세요!
                </p>
                <div className="bg-indigo-50 border-2 border-indigo-400 rounded-2xl py-4 px-3 text-2xl font-black tracking-widest text-indigo-900 select-all">
                  {generatedRecoveryCode}
                </div>
                <button
                  onClick={closeLockModal}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-extrabold text-sm shadow"
                >
                  메모했습니다 (닫기)
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <EnglishStudyApp />
    </AppErrorBoundary>
  );
}
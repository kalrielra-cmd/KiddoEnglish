// Gemini Vision API 헬퍼 (기기 localStorage에 저장된 사용자 API 키 사용)
const GEMINI_KEY_STORAGE = 'kiddo_english_gemini_api_key_v1';
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];

export const getSavedGeminiApiKey = () => {
  try {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(GEMINI_KEY_STORAGE);
      if (saved && saved.trim()) return saved.trim();
    }
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_GEMINI_API_KEY) {
      return String(import.meta.env.VITE_GEMINI_API_KEY).trim();
    }
  } catch {
    // ignore
  }
  return '';
};

export const saveGeminiApiKey = (key) => {
  try {
    if (typeof window === 'undefined') return;
    const trimmed = String(key || '').trim();
    if (!trimmed) {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    } else {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    }
  } catch {
    // ignore
  }
};

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve({ base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'));
    reader.readAsDataURL(file);
  });

// 스마트폰 고해상도 사진을 적정 크기(최대 1600px JPEG)로 압축해 빠르고 안정적으로 전송
const compressImageForGemini = (file, maxDim = 1600, quality = 0.85) =>
  new Promise((resolve, reject) => {
    if (typeof document === 'undefined' || !file.type?.startsWith('image/')) {
      fileToBase64(file).then(resolve).catch(reject);
      return;
    }
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({ base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' });
      } catch {
        fileToBase64(file).then(resolve).catch(reject);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      fileToBase64(file).then(resolve).catch(reject);
    };
    img.src = objectUrl;
  });

const safeParseJson = (rawText) => {
  const text = String(rawText || '').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text;
  try {
    return JSON.parse(candidate);
  } catch {
    const startObj = candidate.indexOf('{');
    const startArr = candidate.indexOf('[');
    if (startObj !== -1 && (startArr === -1 || startObj < startArr)) {
      const endObj = candidate.lastIndexOf('}');
      if (endObj > startObj) return JSON.parse(candidate.slice(startObj, endObj + 1));
    }
    if (startArr !== -1) {
      const endArr = candidate.lastIndexOf(']');
      if (endArr > startArr) return JSON.parse(candidate.slice(startArr, endArr + 1));
    }
    throw new Error('AI 응답 JSON 형식을 해석하지 못했습니다.');
  }
};

const callGemini = async ({ apiKey, parts, responseSchema }) => {
  const key = String(apiKey || '').trim();
  if (!key) throw new Error('Gemini API 키가 없습니다.');

  const payload = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      responseMimeType: responseSchema ? 'application/json' : 'text/plain',
      ...(responseSchema ? { responseSchema } : {})
    }
  };

  let lastErr = null;
  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) throw new Error('Gemini 응답이 비어 있습니다.');
        return text;
      }
      const errBody = await res.json().catch(() => ({}));
      const errMsg = errBody?.error?.message || `HTTP ${res.status}`;
      // 모델 미지원/종료 메시지면 다음 후보 모델로 자동 재시도
      if (
        res.status === 404 ||
        /no longer available|not found|unsupported model/i.test(errMsg)
      ) {
        lastErr = new Error(`Gemini 오류: ${errMsg}`);
        continue;
      }
      if (res.status === 400 || res.status === 403 || res.status === 401) {
        throw new Error(`API 키 오류: ${errMsg}`);
      }
      lastErr = new Error(`Gemini 오류: ${errMsg}`);
    } catch (e) {
      lastErr = e;
      if (String(e?.message || '').startsWith('API 키 오류')) throw e;
    }
  }
  throw lastErr || new Error('Gemini 연결에 실패했습니다.');
};

export const testGeminiApiKey = async (apiKey) => {
  const text = await callGemini({
    apiKey,
    parts: [{ text: 'Say OK in one word.' }]
  });
  return text.trim();
};

export const analyzeReadingWithGemini = async (file, apiKey) => {
  const { base64, mimeType } = await compressImageForGemini(file);
  const text = await callGemini({
    apiKey,
    parts: [
      {
        text: "이 이미지에 있는 영어 문장들을 빠짐없이 추출해줘. 초등학교 3학년 아이가 읽고 따라할 수 있도록 각 문장별로 'english(영어 원문)', 'pronunciation(소리 나는 대로 적은 한글 발음, 반드시 괄호 () 안에 표기)', 'korean(친근한 한글 해석)'을 작성해줘. 반드시 지정된 JSON 배열로만 반환해."
      },
      { inlineData: { mimeType, data: base64 } }
    ],
    responseSchema: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          english: { type: 'STRING' },
          pronunciation: { type: 'STRING' },
          korean: { type: 'STRING' }
        },
        required: ['english', 'pronunciation', 'korean']
      }
    }
  });
  return safeParseJson(text);
};

export const analyzeVocabWithGemini = async (file, apiKey) => {
  const { base64, mimeType } = await compressImageForGemini(file);
  const text = await callGemini({
    apiKey,
    parts: [
      {
        text: "이 사진에 있는 영어 단어와 숙어 목록을 빠짐없이 추출해줘. 사진에 한글 뜻이나 영영 풀이가 이미 적혀 있으면 최대한 살리고, 없으면 초등학교 3학년 눈높이에 맞게 작성해줘. 각 항목마다 'word', 'meaning(간단한 한글 뜻)', 'engMeaning(쉬운 영영 풀이)', 'isIdiom(두 단어 이상 숙어면 true)', 'sentence(초등용 짧은 영어 예문)', 'pronunciation(예문 한글 발음, 괄호 안에 표기)', 'korean(예문 한글 해석)', 'idiomTip(짧은 팁)'을 작성해줘. 날짜·점수·낙서·제목은 제외하고 반드시 JSON 배열로만 반환해."
      },
      { inlineData: { mimeType, data: base64 } }
    ],
    responseSchema: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          word: { type: 'STRING' },
          meaning: { type: 'STRING' },
          engMeaning: { type: 'STRING' },
          isIdiom: { type: 'BOOLEAN' },
          sentence: { type: 'STRING' },
          pronunciation: { type: 'STRING' },
          korean: { type: 'STRING' },
          idiomTip: { type: 'STRING' }
        },
        required: ['word', 'meaning', 'sentence', 'pronunciation', 'korean']
      }
    }
  });
  return safeParseJson(text);
};

export const analyzeGrammarWithGemini = async (file, apiKey, { asAnswerPage = false } = {}) => {
  const { base64, mimeType } = await compressImageForGemini(file);
  const instruction = asAnswerPage
    ? '이 사진은 영문법 문제집의 정답/해설 페이지입니다. 사진 속 정답과 해설을 answerNotes에 깔끔하게 정리하고, 각 문항의 정답이 보이면 questions 배열에도 반드시 모두 넣어줘. 그리고 이 정답들과 관련된 핵심 문법 규칙을 rules 배열에 최소 1개 이상 정리해줘.'
    : '이 사진은 영문법 교재 또는 영문법 문제 페이지입니다. 아주 중요: rules와 questions를 절대 빈 배열로 비워두지 마! (1) 만약 문법 설명 없이 문제만 찍혀 있더라도, 사진 속 문제를 분석해서 그 문제를 풀기 위해 필요한 핵심 문법 개념을 rules 배열에 최소 2~4개 꼭 작성해줘(규칙 제목, 초등 3학년 눈높이 설명, 예문, 한글 발음, 한글 해석, 팁). (2) 사진에 보이는 연습문제는 하나도 빠짐없이 questions 배열에 넣고 보기(options), 정확한 정답(answer), 쉬운 해설(explanation)을 함께 작성해줘. (3) unit(단원명), topic(핵심 주제), summary(한 줄 요약)도 알맞게 채워줘.';

  const text = await callGemini({
    apiKey,
    parts: [
      { text: `${instruction} 반드시 지정된 JSON 객체 형식으로만 반환해.` },
      { inlineData: { mimeType, data: base64 } }
    ],
    responseSchema: {
      type: 'OBJECT',
      properties: {
        unit: { type: 'STRING' },
        topic: { type: 'STRING' },
        summary: { type: 'STRING' },
        rules: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              title: { type: 'STRING' },
              rule: { type: 'STRING' },
              example: { type: 'STRING' },
              pronunciation: { type: 'STRING' },
              korean: { type: 'STRING' },
              tip: { type: 'STRING' }
            },
            required: ['title', 'rule']
          }
        },
        questions: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              question: { type: 'STRING' },
              options: { type: 'ARRAY', items: { type: 'STRING' } },
              answer: { type: 'STRING' },
              explanation: { type: 'STRING' }
            },
            required: ['question', 'answer']
          }
        },
        answerNotes: { type: 'STRING' }
      },
      required: ['unit', 'topic', 'summary', 'rules', 'questions']
    }
  });
  return safeParseJson(text);
};

// 한 단원의 사진 여러 장(개념·Words·문제·정답)을 한 번에 분석해 모든 탭(영문법+단어+읽기)에 통합 등록
export const analyzeUnifiedUnitWithGemini = async (files, apiKey, { asAnswerPage = false } = {}) => {
  const fileList = Array.isArray(files) ? files : [files];
  const compressed = await Promise.all(fileList.map((f) => compressImageForGemini(f)));
  const imageParts = compressed.map(({ base64, mimeType }) => ({
    inlineData: { mimeType, data: base64 }
  }));

  const instruction = asAnswerPage
    ? '이 사진들은 영문법 교재의 정답/해설 페이지입니다. 정답과 해설을 answerNotes에 정리하고, 문항별 정답을 questions에, 핵심 문법 규칙을 rules에 정리해줘.'
    : '이 사진들은 초등 영문법 교재의 한 단원(개념, Words 단어 박스, Warm Up/Check Up/Step Up 문제 등)입니다. 아주 중요: (1) unit(단원명), topic(핵심 주제), summary(한 줄 요약) 작성. (2) rules 배열에 핵심 문법 규칙을 최소 2~5개 자세히 정리(제목, 초등 눈높이 설명, 예문, 한글 발음, 해석, 팁). (3) questions 배열에 보이는 문제를 빠짐없이 넣고 보기(options), 정확한 정답(answer), 쉬운 해설(explanation)을 채워줘. (4) vocabWords 배열에 Words 박스나 본문에 나온 주요 단어·숙어를 모두 추출해 한글 뜻, 쉬운 영영풀이, 짧은 예문, 발음, 해석, 팁을 채워줘. (5) readingSentences 배열에 따라 읽기 좋은 짧은 영어 문장(예문 포함) 3~8개를 한글 발음(괄호 포함), 한글 해석과 함께 채워줘.';

  const text = await callGemini({
    apiKey,
    parts: [
      { text: `${instruction} 반드시 지정된 JSON 객체 형식으로만 반환해.` },
      ...imageParts
    ],
    responseSchema: {
      type: 'OBJECT',
      properties: {
        unit: { type: 'STRING' },
        topic: { type: 'STRING' },
        summary: { type: 'STRING' },
        rules: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              title: { type: 'STRING' },
              rule: { type: 'STRING' },
              example: { type: 'STRING' },
              pronunciation: { type: 'STRING' },
              korean: { type: 'STRING' },
              tip: { type: 'STRING' }
            },
            required: ['title', 'rule']
          }
        },
        questions: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              question: { type: 'STRING' },
              options: { type: 'ARRAY', items: { type: 'STRING' } },
              answer: { type: 'STRING' },
              explanation: { type: 'STRING' }
            },
            required: ['question', 'answer']
          }
        },
        vocabWords: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              word: { type: 'STRING' },
              meaning: { type: 'STRING' },
              engMeaning: { type: 'STRING' },
              isIdiom: { type: 'BOOLEAN' },
              sentence: { type: 'STRING' },
              pronunciation: { type: 'STRING' },
              korean: { type: 'STRING' },
              idiomTip: { type: 'STRING' }
            },
            required: ['word', 'meaning']
          }
        },
        readingSentences: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              english: { type: 'STRING' },
              pronunciation: { type: 'STRING' },
              korean: { type: 'STRING' }
            },
            required: ['english', 'pronunciation', 'korean']
          }
        },
        answerNotes: { type: 'STRING' }
      },
      required: ['unit', 'topic', 'summary', 'rules', 'questions', 'vocabWords', 'readingSentences']
    }
  });
  return safeParseJson(text);
};

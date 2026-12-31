// 기기(브라우저) 내장 온디바이스 OCR 유틸리티 (API 키 불필요)
// 사진을 외부 서버로 보내지 않고 tesseract.js로 기기 안에서 직접 텍스트를 추출합니다.

export const runLocalOcr = async (file, { lang = 'eng+kor', onProgress } = {}) => {
  const { createWorker } = await import('tesseract.js');
  const notify = (status, progress) => {
    if (typeof onProgress === 'function') {
      onProgress({ status, progress: Math.max(0, Math.min(100, Math.round(progress))) });
    }
  };

  notify('기기 내 문자 인식 엔진 준비 중...', 5);

  const worker = await createWorker(lang, 1, {
    logger: (m) => {
      if (!m) return;
      const pct = typeof m.progress === 'number' ? m.progress * 100 : 0;
      if (m.status === 'recognizing text') {
        notify('사진 속 글자를 읽는 중...', 35 + pct * 0.6);
      } else if (m.status === 'loading language traineddata') {
        notify('언어 데이터 불러오는 중... (첫 1회)', 10 + pct * 0.25);
      } else {
        notify('문자 인식 준비 중...', Math.max(10, pct * 0.3));
      }
    }
  });

  try {
    const result = await worker.recognize(file);
    notify('분석 완료!', 100);
    return String(result?.data?.text || '').trim();
  } finally {
    await worker.terminate();
  }
};

const cleanLines = (text) =>
  String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[|]/g, 'I')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 2);

const hasEnglish = (str) => /[A-Za-z]{2,}/.test(str);
const hasKorean = (str) => /[가-힣]/.test(str);

// 1. 읽기 책 문장 파서
export const parseReadingSentencesFromText = (text) => {
  const rawLines = cleanLines(text);
  const englishOnly = rawLines
    .filter((line) => hasEnglish(line))
    .map((line) => line.replace(/^\d+[.)]\s*/, '').trim());

  const merged = englishOnly
    .join(' ')
    .replace(/\s+([.,!?])/g, '$1')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3 && hasEnglish(s));

  const unique = [];
  const seen = new Set();
  for (const s of merged) {
    const key = s.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push({
        english: s,
        pronunciation: '(기기에서 추출됨 · 필요시 수정)',
        korean: ''
      });
    }
  }
  return unique;
};

// 2. 영단어·숙어 파서
export const parseVocabItemsFromText = (text) => {
  const lines = cleanLines(text);
  const items = [];
  const seen = new Set();

  for (const rawLine of lines) {
    const line = rawLine.replace(/^\d+[.)]\s*/, '').trim();
    if (!line || !hasEnglish(line)) continue;

    // 패턴 A: "word - 뜻", "word : 뜻", "word 뜻"
    let word = '';
    let meaning = '';

    const delimMatch = line.match(/^([A-Za-z][A-Za-z\s'\-]{0,36}?)\s*[:=\-–—]\s*(.+)$/);
    if (delimMatch) {
      word = delimMatch[1].trim();
      meaning = delimMatch[2].trim();
    } else if (hasKorean(line)) {
      const korStart = line.search(/[가-힣]/);
      if (korStart > 0) {
        word = line.slice(0, korStart).replace(/[.,;()[\]]+$/g, '').trim();
        meaning = line.slice(korStart).trim();
      }
    } else {
      const trimmedWord = line.replace(/[^A-Za-z\s'\-]/g, ' ').replace(/\s+/g, ' ').trim();
      if (trimmedWord && trimmedWord.split(' ').length <= 4) {
        word = trimmedWord;
        meaning = '(뜻 입력 필요)';
      }
    }

    if (!word || word.length < 2) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    items.push({
      word,
      meaning: meaning || '(뜻 입력 필요)',
      engMeaning: '',
      isIdiom: word.includes(' '),
      sentence: '',
      pronunciation: '',
      korean: '',
      idiomTip: ''
    });
  }

  return items;
};

// 3. 영문법 교재 / 정답 페이지 파서
export const parseGrammarFromText = (text, { asAnswerPage = false, fallbackUnitName = '' } = {}) => {
  const lines = cleanLines(text);
  if (lines.length === 0) {
    return {
      unit: fallbackUnitName || '새 영문법 단원',
      topic: '',
      summary: '',
      rules: [],
      questions: [],
      answerNotes: ''
    };
  }

  if (asAnswerPage) {
    const extractedQs = [];
    for (const line of lines) {
      const m = line.match(/^(?:Q|q)?\s*(\d{1,3})\s*[.):\-]\s*(.+)$/);
      if (m) {
        extractedQs.push({
          question: `문제 ${m[1]}번 (정답 페이지에서 추출)`,
          options: [],
          answer: m[2].trim(),
          explanation: ''
        });
      }
    }
    return {
      unit: fallbackUnitName || '영문법 정답 메모',
      topic: '정답 및 해설 페이지',
      summary: '기기에서 추출한 정답 내용입니다. 비밀번호 잠금 해제 시에만 보입니다.',
      rules: [],
      questions: extractedQs,
      answerNotes: lines.join('\n')
    };
  }

  const unitLine = lines.find((l) => /unit|lesson|chapter|grammar|be동사|동사|명사|형용사/i.test(l));
  const unit = fallbackUnitName || (unitLine ? unitLine.slice(0, 48) : lines[0].slice(0, 40));

  const rules = [];
  const questions = [];
  const ruleBuffer = [];

  for (const line of lines) {
    if (line === unitLine) continue;
    const isQuestion =
      /^(?:Q|q)?\s*\d{1,2}\s*[.)]\s+/.test(line) ||
      /_{2,}|\(\s*\)|\[.*\/.*\]/.test(line) ||
      /\?\s*$/.test(line);

    if (isQuestion) {
      const cleanedQ = line.replace(/^(?:Q|q)?\s*\d{1,2}\s*[.)]\s*/, '').trim();
      if (cleanedQ.length >= 4) {
        questions.push({
          question: cleanedQ,
          options: [],
          answer: '(정답 입력 필요)',
          explanation: ''
        });
      }
      continue;
    }

    ruleBuffer.push(line);
  }

  for (let i = 0; i < ruleBuffer.length; i++) {
    const line = ruleBuffer[i];
    if (hasEnglish(line)) {
      rules.push({
        title: `핵심 ${rules.length + 1}`,
        rule: hasKorean(line) ? line : '사진에서 추출한 예문입니다.',
        example: line,
        pronunciation: '',
        korean: hasKorean(line) ? '' : '(해석 입력 필요)',
        tip: ''
      });
    } else if (hasKorean(line) && line.length >= 4) {
      const nextLine = ruleBuffer[i + 1];
      const nextIsEng = nextLine && hasEnglish(nextLine) && !hasKorean(nextLine);
      rules.push({
        title: line.slice(0, 26),
        rule: line,
        example: nextIsEng ? nextLine : '',
        pronunciation: '',
        korean: '',
        tip: ''
      });
      if (nextIsEng) i += 1;
    }
    if (rules.length >= 12) break;
  }

  return {
    unit,
    topic: '기기 사진 인식 등록',
    summary: lines.slice(0, 2).join(' · ').slice(0, 120),
    rules,
    questions,
    answerNotes: ''
  };
};

const dictionaries = {
  en: {
    navigation: "Workspace", navHome: "Overview", navLessons: "Practical lessons",
    navSession04: "Session 04", navSession05: "Session 05", navSession06: "Session 06", navSession07: "Session 07",
    expandLessons: "Show lessons", collapseLessons: "Hide lessons",
    localPreview: "Local application", localApi: "Local FastAPI backend", workspaceCaption: "Learn & practice", apiPending: "Checking API…", apiConnected: "API connected", previewOnly: "API not connected",
    footerNote: "Built for practical multimedia learning", languageButton: "عربي",
    homeEyebrow: "MULTIMEDIA", heroKicker: "YOUR DIGITAL IMAGE LAB",
    heroTitleA: "Understand the image", heroTitleB: "one pixel at a time.",
    heroDescription: "A hands-on learning space for image processing, color models, and multimedia programming — grounded in the practical course material.",
    heroPrimary: "Start with Session 04", heroSecondary: "All sessions",
    heroFactSessions: "Sessions 04–07", heroFactSource: "Instructor source code", heroFactStack: "Python 3.12 · OpenCV",
    howItWorksTitle: "How a session works", howItWorksSubtitle: "Every run uses the instructor's own code, unchanged.",
    navSessions: "Sessions", lessonsButton: "Lessons", lessonsTitle: "Practical sessions",
    lessonsSubtitle: "Four sessions, straight from the course source files.", viewAllLessons: "View all lessons",
    session04: "Digital Images with OpenCV & Matplotlib", session05: "Image Histogram with Python & OpenCV",
    session06: "Color Models: CMY & CMYK with Python & OpenCV",
    session07: "Image Quantization with Python, NumPy & OpenCV",
    sourceFileFound: "Source file found", sourcePending: "Instructor source verification pending",
    session04Desc: "Image arrays, image properties, grayscale conversion, thresholding, resizing, rotation, and display concepts.",
    session05Desc: "Image histograms, pixel intensity distributions, manual counting, OpenCV histogram functions, and masking.",
    session06Desc: "Subtractive color representation, CMY channels, CMYK ink separations, and RGB reconstruction.",
    session07Desc: "Bit-depth reduction: linspace bin edges, digitize indexing, 5/4/3/2-bit quantized images, and the 2-bit and 1-bit array tasks.",
    openLesson: "Open lesson", learningFlow: "A practical learning loop", learningFlowDesc: "Move from an image to an experiment, then understand the code behind the result.",
    stepUpload: "Choose an image", stepUploadDesc: "Work with your own image files.", stepChooseOperation: "Choose an operation", stepChooseOperationDesc: "Select an operation available in the academic source.",
    stepUnderstand: "Understand the code", stepUnderstandDesc: "Follow the code and its explanation.", stepExperiment: "Review the result", stepExperimentDesc: "Inspect the processed image and its image data.",
    lessonsEyebrow: "COURSE LIBRARY", lessonsHeading: "Practical lessons", lessonsIntro: "The lesson list follows the project specification. Session names below are read from the source-file headers where available.", lessonDetail: "Lesson workspace", sourceNote: "Sessions 04–07 use the academic Python source files supplied for this project.",
    uploadTitle: "Your image workspace", uploadDescription: "Choose up to five images. Previews stay in your browser; when you run a supported operation, the selected image is sent to your local FastAPI backend.",
    dropTitle: "Drop images here or browse files", dropDescription: "PNG, JPG, JPEG, or WEBP · Up to 5 images", dropHint: "Upload an image, choose an available Session 04, 05, 06, or 07 operation, then run it",
    selectedImages: "Selected images", noImages: "No images selected yet.", imageDimensions: "Dimensions", imagePixels: "Total pixels", imageSize: "File size",
    operationsTitle: "Lesson operations", operationsPending: "Session-specific operations",
    operationsDescription: "Session 04 image operations, Session 05 histograms, Session 06 CMY/CMYK processing, and Session 07 quantization are connected to the local API.",
    sourceBackedOperations: "Course operations",
    clipboardUnavailable: "Could not copy the code. Allow clipboard access and try again.",
    backToLessons: "Back to lessons", operationSelected: "Operation selected and source code displayed. Press Run operation to process the image.", loadingOperations: "Loading operations from FastAPI…", imageLimitReached: "You can preview up to five images at a time.", invalidImage: "Choose a PNG, JPG, JPEG, or WEBP image.",
    imageLoadError: "This image could not be previewed by the browser.", imageAdded: "Image added to the local preview.", imageRemoved: "Image removed from the preview.", breadcrumbHome: "Overview", notFound: "Page not found", notFoundDescription: "The requested view does not exist.",
    returnHome: "Return to overview"
  },
  ar: {
    navigation: "مساحة العمل", navHome: "نظرة عامة", navLessons: "الدروس العملية",
    navSession04: "السكشن 04", navSession05: "السكشن 05", navSession06: "السكشن 06", navSession07: "السكشن 07",
    expandLessons: "إظهار الدروس", collapseLessons: "إخفاء الدروس",
    localPreview: "التطبيق المحلي", localApi: "خادم FastAPI المحلي", workspaceCaption: "التعلم والتطبيق", apiPending: "جارٍ فحص الاتصال…", apiConnected: "الـ API متصل", previewOnly: "الـ API غير متصل",
    footerNote: "منصة للتعلم العملي في الملتيميديا", languageButton: "English",
    homeEyebrow: "MULTIMEDIA", heroKicker: "معملك الرقمي لمعالجة الصور",
    heroTitleA: "افهم الصورة", heroTitleB: "بكسلًا بعد بكسل.",
    heroDescription: "مساحة تعليمية عملية لمعالجة الصور ونماذج الألوان وبرمجة الوسائط المتعددة، مع الالتزام بالمحتوى العملي للمقرر.",
    heroPrimary: "ابدأ بالسكشن 04", heroSecondary: "كل الجلسات",
    heroFactSessions: "السكاشن 04–07", heroFactSource: "كود المحاضر الرسمي", heroFactStack: "Python 3.12 · OpenCV",
    howItWorksTitle: "كيف يعمل الدرس", howItWorksSubtitle: "كل خطوة بتشتغل على كود المحاضر نفسه، من غير أي تعديل.",
    navSessions: "الجلسات", lessonsButton: "الدروس العملية", lessonsTitle: "الجلسات العملية",
    lessonsSubtitle: "أربع جلسات من ملفات المقرر الأصلية.", viewAllLessons: "عرض كل الدروس",
    session04: "الصور الرقمية باستخدام OpenCV وMatplotlib", session05: "مدرج الصور باستخدام Python وOpenCV",
    session06: "نماذج الألوان CMY وCMYK باستخدام Python وOpenCV", session07: "تكميم الصور باستخدام Python وNumPy وOpenCV",
    sourceFileFound: "ملف المصدر موجود", sourcePending: "التحقق من النسخة الرسمية للمحاضر لم يكتمل",
    session04Desc: "مصفوفات الصور وخصائصها والتحويل إلى رمادي والعتبة وتغيير الحجم والتدوير والعرض.",
    session05Desc: "مدرج الصور وتوزيع درجات البكسل والعد اليدوي ودوال المدرج في OpenCV واستخدام الأقنعة.",
    session06Desc: "تمثيل الألوان الطرحي وقنوات CMY وفصل أحبار CMYK وإعادة بناء RGB.",
    session07Desc: "تقليل عمق البت: حدود الحزينات بـ linspace وفهرسة digitize وصور مكممة بـ 5 و4 و3 و2 بت ومهمتا المصفوفة 2 بت و1 بت.", openLesson: "افتح الدرس", learningFlow: "خطوات التعلم العملي",
    learningFlowDesc: "ابدأ بصورة، جرّب عملية، ثم افهم الكود المسؤول عن النتيجة.", stepUpload: "اختر صورة", stepUploadDesc: "اشتغل على صورك الخاصة.",
    stepChooseOperation: "اختار عملية", stepChooseOperationDesc: "اختار عملية موجودة في المصدر الأكاديمي.", stepUnderstand: "افهم الكود", stepUnderstandDesc: "تابع الكود والشرح المرتبط به.",
    stepExperiment: "راجع النتيجة", stepExperimentDesc: "شوف الصورة الناتجة وبياناتها.", lessonsEyebrow: "مكتبة المقرر", lessonsHeading: "الدروس العملية",
    lessonsIntro: "قائمة الدروس تتبع مواصفات المشروع. أسماء الجلسات أدناه مأخوذة من عناوين ملفات المصدر عند توفرها.",
    lessonDetail: "مساحة الدرس", sourceNote: "تعتمد Sessions 04–07 على ملفات Python الأكاديمية المقدمة للمشروع.",
    uploadTitle: "مساحة الصور الخاصة بك", uploadDescription: "اختَر حتى خمس صور. المعاينة بتفضل داخل المتصفح؛ وعند تنفيذ عملية مدعومة، الصورة المختارة بتتبعت إلى FastAPI المحلي على جهازك.",
    dropTitle: "اسحب الصور هنا أو تصفّح الملفات", dropDescription: "PNG أو JPG أو JPEG أو WEBP · بحد أقصى 5 صور", dropHint: "ارفع صورة، واختار عملية متاحة من Session 04 أو 05 أو 06، ثم اضغط تنفيذ العملية",
    selectedImages: "الصور المختارة", noImages: "لم يتم اختيار صور بعد.", imageDimensions: "الأبعاد", imagePixels: "إجمالي البكسلات", imageSize: "حجم الملف",
    operationsTitle: "عمليات الدرس", operationsPending: "عمليات خاصة بكل سكشن",
    operationsDescription: "عمليات الصور في Session 04 والمدرجات في Session 05 وتحويلات CMY/CMYK في Session 06 متصلة بالـ API المحلي.",
    sourceBackedOperations: "عمليات المقرر",
    clipboardUnavailable: "تعذر نسخ الكود. اسمح بالوصول إلى الحافظة ثم حاول مرة أخرى.",
    backToLessons: "العودة للدروس", operationSelected: "تم اختيار العملية وعرض كود المحاضر. اضغط تنفيذ العملية لمعالجة الصورة.", loadingOperations: "جارٍ تحميل العمليات من FastAPI…", imageLimitReached: "يمكنك معاينة خمس صور كحد أقصى في المرة الواحدة.", invalidImage: "اختر صورة بصيغة PNG أو JPG أو JPEG أو WEBP.",
    imageLoadError: "تعذرت معاينة هذه الصورة في المتصفح.", imageAdded: "تمت إضافة الصورة للمعاينة المحلية.", imageRemoved: "تمت إزالة الصورة من المعاينة.", breadcrumbHome: "نظرة عامة", notFound: "الصفحة غير موجودة", notFoundDescription: "العرض المطلوب غير متاح.", returnHome: "العودة للرئيسية"
  }
};

const documentMeta = {
  en: {
    title: "Multimedia Lab: image processing with OpenCV and NumPy",
    description: "A hands-on lab for the Multimedia Systems course. Run the instructor's own OpenCV and NumPy code on your images across Sessions 04 to 07, and read the source behind every result.",
    socialTitle: "Multimedia Lab: image processing with OpenCV and NumPy",
    socialDescription: "Run the instructor's own OpenCV and NumPy code on your images across Sessions 04 to 07, and read the source behind every result.",
    imageAlt: "Multimedia Lab: the four-square mark on a dark card, with the line Understand the image, one pixel at a time.",
    locale: "en_US",
    alternate: "ar_AR"
  },
  ar: {
    title: "معمل الوسائط المتعددة: معالجة الصور بـ OpenCV وNumPy",
    description: "معمل تطبيقي لمقرر الوسائط المتعددة: شغّل كود المحاضر بـ OpenCV وNumPy على صورك في الجلسات 04 إلى 07، واطّلع على المصدر وراء كل نتيجة.",
    socialTitle: "معمل الوسائط المتعددة: معالجة الصور بـ OpenCV وNumPy",
    socialDescription: "شغّل كود المحاضر بـ OpenCV وNumPy على صورك في الجلسات 04 إلى 07، واطّلع على المصدر وراء كل نتيجة.",
    imageAlt: "معمل الوسائط المتعددة: شعار المربعات الأربعة على بطاقة داكنة.",
    locale: "ar_AR",
    alternate: "en_US"
  }
};

let currentLanguage = "en";

function setMetaContent(selector, value) {
  const node = document.querySelector(selector);
  if (node && value) node.setAttribute("content", value);
}

export function applyDocumentMeta() {
  const meta = documentMeta[currentLanguage] || documentMeta.en;
  document.title = meta.title;
  setMetaContent('meta[name="description"]', meta.description);
  setMetaContent('meta[property="og:title"]', meta.socialTitle);
  setMetaContent('meta[property="og:description"]', meta.socialDescription);
  setMetaContent('meta[property="og:locale"]', meta.locale);
  setMetaContent('meta[property="og:locale:alternate"]', meta.alternate);
  setMetaContent('meta[property="og:image:alt"]', meta.imageAlt);
  setMetaContent('meta[name="twitter:title"]', meta.socialTitle);
  setMetaContent('meta[name="twitter:description"]', meta.socialDescription);
  setMetaContent('meta[name="twitter:image:alt"]', meta.imageAlt);
}


export function getLanguage() { return currentLanguage; }
export function setLanguage(language) {
  currentLanguage = language === "ar" ? "ar" : "en";
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentLanguage === "ar" ? "rtl" : "ltr";
  applyDocumentMeta();
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;
    if (dictionaries[currentLanguage][key]) element.textContent = dictionaries[currentLanguage][key];
  });
  const toggle = document.getElementById("language-toggle");
  if (toggle) toggle.innerHTML = `${t("languageButton")} <span class="language-globe" data-icon="globe"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg></span>`;
}
export function toggleLanguage() { setLanguage(currentLanguage === "en" ? "ar" : "en"); }
export function t(key) { return dictionaries[currentLanguage][key] ?? dictionaries.en[key] ?? key; }

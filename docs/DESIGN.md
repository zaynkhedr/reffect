# نظام التصميم: `@reffect/design`

المصدر الوحيد لشكل الموقع (`apps/web`) والاستوديو (`apps/studio`). أي تعديل هنا يصل إلى التطبيقين.

## 1. أين أعدّل؟

| أريد تغيير | الملف (داخل `packages/design/src`) |
|---|---|
| لون، استدارة، خط، حركة | `tokens.ts` ثم أعد توليد `theme.css` |
| خط رفيع، ظل، قائمة منسدلة، عنوان | `ui.css` |
| خلفية القسم الأول الملوّنة | `wash.css` |
| شكل زر أو حقل أو جزء من شبكة المحرر | `styles.ts` |
| مكوّن React | `react/` |
| سلوك الوضع النهاري والليلي | `theme.ts` |

```bash
pnpm --filter @reffect/design build   # يولّد theme.css من tokens.ts (لا تعدّله يدوياً)
pnpm --filter @reffect/design check   # يفشل إن كان theme.css قديماً
pnpm typecheck
```

## 2. الاستخدام في تطبيق

```css
@import "tailwindcss";
@import "@reffect/design/theme.css";
@import "@reffect/design/wash.css";
@import "@reffect/design/ui.css";   /* يجعل Tailwind يقرأ أصناف styles.ts و react/ */
```

```ts
import { color, motion } from '@reffect/design';
import { iconBtn } from '@reffect/design/styles';
import { Logo } from '@reffect/design/react';
import { themeScript } from '@reffect/design/theme';
```

الحزمة تُنشر كمصدر TypeScript، لذلك يضيفها كل تطبيق إلى `transpilePackages`.

## 3. الرموز (`tokens.ts`)

### الألوان

لوحة Tailwind الافتراضية محذوفة، فلا توجد إلا هذه الألوان. الاسم في CSS بصيغة `fg-muted`.

| الاسم | ليلي | نهاري | الاستخدام |
|---|---|---|---|
| `canvas` | `#08060A` | `#FFFFFF` | خلفية التطبيق |
| `bg` | `#110F14` | `#F7F6F9` | البطاقات والأقسام |
| `panel` | `#17141B` | `#F4F3F6` | اللوحات والقوائم |
| `raised` | `#25212B` | `#E8E6EC` | المرور والتحديد |
| `line` | أبيض 10% | داكن 10% | الحدود |
| `line-strong` | أبيض 18% | داكن 18% | حدود أوضح |
| `fg` | `#FFFFFF` | `#08060A` | النص الأساسي |
| `fg-muted` | `#D4D4D4` | `#45424C` | النص الثانوي والأيقونات |
| `fg-subtle` | `#A3A3A3` | `#6B6872` | التلميحات |
| `focus` | `#00C2FF` | `#0077A8` | حلقة التركيز، النقطة المختارة، الفاصل، تحديد الخط الزمني |
| `logo-core` | `#FFFFFF` | `#08060A` | منتصف الشعار |

ألوان العلامة ثابتة في الوضعين: `cyan #00C2FF`، `amber #FFC200`، `crimson #FF002C`، `green #00FF2C`.
النص فوقها: `on-cyan` و`on-amber` و`on-green` بقيمة `#171717`، و`on-crimson` أبيض.
وتوجد `white` و`black` للاستخدام فوق المقاطع فقط. ألوان المسارات (`track`): `audio` سماوي، `text` كهرماني،
`effect` قرمزي، `video` محايد.

### الاستدارة والخطوط والحركة

- `radius`: `sm` 8px، `md` 10px، `lg` 16px، `xl` 24px.
- `font`: `sans` هو Noto Sans، و`serif` هو Noto Serif، مع Noto Arabic وNaskh للعربية، و`mono` خط النظام.
  `fontByLang` يقدّم خطوط اليابانية والكورية والصينية حسب لغة الصفحة.
- `motion.duration` بالثواني: `fast` 0.12، `base` 0.2، `slow` 0.36.
- `motion.ease`: `standard` و`enter` و`exit`. و`motion.spring` للحركات النابضية.

## 4. الشكل المشترك

### `ui.css`

| العنصر | وظيفته |
|---|---|
| `--site-line` | لون خطوط الشبكة (مصمت حتى لا تتراكم الخطوط المتقاطعة) |
| `--menu-shadow`، `--dialog-shadow` | ظل القوائم وظل النوافذ |
| `--tile-from/to/edge/shadow` | بطاقات الأدوات البارزة |
| `.headline` | عنوان بخط Serif |
| `menu-surface` | لوحة القائمة المنسدلة مع حركة نزول قصيرة. الموضع على من يفتحها |
| `menu-item` | صف داخل القائمة بارتفاع 32px |

### `wash.css`

`hero-wash`: ثلاث إضاءات بألوان العلامة مع حبيبات خفيفة، ثابتة دون حركة.

## 5. الأنماط (`styles.ts`)

سلاسل أصناف جاهزة تُمرَّر إلى `className`.

| الاسم | الوصف |
|---|---|
| `focusRing`، `focusRingError`، `linkFocus` | حلقة التركيز: عادية، وللخطأ، وللروابط |
| `primaryBtn`، `secondaryBtn` | زرا النماذج بعرض كامل |
| `fieldBase` | حقل الإدخال |
| `pillPrimary`، `pillSecondary` | الزر الدائري الصغير (32px): ممتلئ أو بإطار |
| `ctaClass` | الزر الكبير في الموقع |
| `createBtn` | زر «مشروع جديد» |
| `importBtn` | زر استيراد أول مقطع |
| `iconBtn`، `iconBtnOn` | زر أيقونة: عادي ومُفعّل |
| `ghostBtn`، `textBtn` | زر نصي هادئ (الاسمان لنفس النمط) |
| `railButton`، `rail` | زر الشريط الجانبي، والشريط نفسه |
| `appBar` | ترويسة المحرر |
| `panelBar`، `timelineBar` | رأس اللوحة، ورأس الخط الزمني |
| `sectionCard`، `sectionLabel` | قسم في المحرر، وعنوانه |
| `column` | عمود الموقع المسطّر |
| `TRACK_FILL`، `CLIP_TINT` | لون زر المسار، ولون المقطع الفاتح: `cyan` `amber` `crimson` `green` |

## 6. المكوّنات (`react/`)

القاعدة: المكوّن يستقبل نصوصه كخصائص، ولا يقرأ حالة أي تطبيق.

| المكوّن | الخصائص | ملاحظات |
|---|---|---|
| `Logo` | `size` (`xs` `sm` `md` `lg` `xl` `xxl` أو رقم)، `wordmark`، `title`، `className` | يعمل على الخادم |
| `ThemeToggle` | خصائص `button` العادية | مرّر `aria-label` و`className` |
| `TooltipLayer` | بلا خصائص | ضعه مرة واحدة. أي عنصر فيه `data-tip` يحصل على تلميح، و`data-tip-side="end"` يضعه بجانب العنصر |
| `ResizeHandle` | `orientation`، `value`، `min`، `max`، `invert`، `rtl`، `label`، `onChange`، `onReset`، `className` | خط 1px ثابت، ومقبض أزرق 2px يظهر من المنتصف. يدعم الأسهم والنقر المزدوج |
| `Switch` | `checked`، `onChange`، `label` | |
| `MacWindow` | `title`، `className`، `children` | إطار نافذة للعرض في الموقع |
| `tile`، `TOOL_PATHS` | | نمط بطاقة الأداة ورسومات `cut` `text` `effect` `audio` |

### الأيقونات

كلها تأخذ لون النص، وتقبل `size` (الافتراضي 16) و`className`. الاستثناءات: `PlayIcon` و`PauseIcon` تقبلان `size` فقط،
و`SeekIcon` يقبل `n` (عدد الثواني) و`forward` و`size` (الافتراضي 18).

`UndoIcon` `RedoIcon` `SplitIcon` `TrashIcon` `PlusIcon` `MinusIcon` `UploadIcon` `FolderIcon` `FilmIcon` `PlayIcon` `PauseIcon` `SearchIcon` `HelpIcon` `GlobeIcon` `TextIcon` `SparklesIcon` `NodesIcon` `RepeatIcon` `Back10Icon` `Forward10Icon` `MagnetIcon` `MaximizeIcon` `MinimizeIcon` `SettingsIcon` `ImageIcon` `MusicIcon` `FileIcon` `ChevronUpIcon` `ChevronDownIcon` `MoreIcon` `RippleIcon` `ArrowStartIcon` `CpuIcon` `MessageIcon` `UserIcon` `CheckIcon` `XIcon` `AlignStartIcon` `AlignCenterIcon` `AlignEndIcon` `DownloadIcon` `SpeakerIcon` `SpeakerOffIcon` `SystemIcon` `SeekIcon` `PointerIcon`

## 7. الوضع النهاري والليلي (`theme.ts`)

- `themeScript`: يوضع داخل `<body>` قبل أول رسم، ويقرأ المفتاح `theme` من `localStorage` أو إعداد النظام.
- `toggleTheme()`: يبدّل ويحفظ.
- `watchTheme()`: يتابع تغيّر النظام، والتبويبات الأخرى، والرجوع بزر Back. يعيد دالة الإلغاء.

الموقع والاستوديو على نطاق واحد، لذلك يشتركان في الاختيار.

## 8. ما ليس في الحزمة

`Modal` و`Select` و`ContextMenu` ومكوّنات المشاريع والخط الزمني تبقى في `apps/studio` لارتباطها بحالته ونصوصه،
وتأخذ شكلها من `styles.ts` و`ui.css`. والمكوّنات التي تقرأ لغة الموقع تبقى في `apps/web`.

## 9. قواعد عند الإضافة

1. استخدم أسماء الألوان (`fg`، `canvas`، `focus`)، ولا تكتب `white` أو `black` إلا فوق مقطع.
2. اكتب الأصناف كنصوص كاملة، فـ Tailwind لا يرى الأسماء المركّبة أثناء التشغيل.
3. نمط يتكرر في التطبيقين مكانه `styles.ts`، ومكوّن بلا حالة تطبيق مكانه `react/`.
4. استخدم الخصائص المنطقية (`start`، `end`، `ps`) حتى تعمل العربية.
5. حدّث هذا الملف مع كل إضافة.

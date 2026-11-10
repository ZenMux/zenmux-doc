# 新版导航与 Integrations 目录 SDD

日期：2026-11-04

## 背景与目标

新版 Resources 导航需要集成总览落点；已有24篇接入/认证/网络教程缺少目录页面。创建中英文目录，按编程、聊天知识、智能体工作流、认证网络组织现有链接。

## 范围与文件

- docs_source/zh/best-practices/index.md：中文源文档。
- docs_source/en/best-practices/index.md：对应英文版本。
- docs_source/zh/config.ts、docs_source/en/config.ts：各语言侧栏加入总览。
- .gitignore：保留生成产物忽略规则，允许维护 docs/sdd/ 文档。
- docs/sdd/2026-11-04-navigation-sdd.md：本说明。

不修改教程、API、权限、认证或计费。路由为 /docs/best-practices/index.html 及 /docs/zh/best-practices/index.html，沿用 VitePress 语言 rewrites。仓库当前不存在 AGENTS 中列出的 translate script，因此在中文源文档后编制对应英文文本。

## 控制流、边界与验证

Resources 根据当前语言链接目录，目录以相对 Markdown 链接进入既有教程。中英文所有链接必须实际存在，侧栏总览不替换工具教程。已检查两种语言的全部目录链接；用户手动检查页面与侧栏。未运行生产 build。

## 发布与兼容

先发布文档，再发布 Home/Next 新导航。无数据迁移；旧教程 URL 保持可达。目录回退只需移除新增页及两处侧栏入口。第二批业务能力不在本次范围。


## 2026-11-06 导航与 Home/Next 一致

背景：Docs 顶栏仍是旧版 Studio/Models/Analytics/Pricing/Developers/Campaign/About Us 列表；旧预览在登录失败后创建虚构的内部账号，导致菜单展示与真实 Home 账号不一致。账号菜单也仍使用旧图标和旧设置 URL。用户要求 Docs 与 Home 的新版导航保持一致。

目标：统一 Studio/Models/Agents/Products/Analytics/Resources/Enterprise 配置、文案、图标、可见性、下拉面板及窄屏导航。保留文档搜索、正文侧栏、语言 rewrites、会员头像、既有登录/退出接口和 API Endpoints 抽屉。非目标：新增文档业务、后台授权、计费或工作台页面；不为 Docs 复制 Home 控制台业务侧栏或修改生成能力。

影响文件：
- `docs_source/.vitepress/theme/navigation/config.ts`、`text.ts`：由 Home 同步的菜单与多语言文案。
- `navigation/icons.ts`、`NavigationIcon.vue`：Home 18 个导航、5 个账号菜单和 6 个菜单/主题控制图标生成的独立 Vue 组件，由名称映射选择组件渲染；无外部 SVG 图片资源。
- `navigation/HeaderTheme.vue`、`use-navigation-theme.ts`：与 Home 相同的浅色/深色/跟随系统选项和图标；同步 VitePress 主题存储，显式模式固定，系统模式跟随 OS；桌面与移动选中态一致。
- `navigation/use-navigation.ts`：读取真实 useAuth 与公开运行配置，按 Home Access 条件过滤；字段逐项校验。
- `navigation/NavigationEntry.vue`、`NavigationPanel.vue`、`SiteNavigation.vue`、`navigation.css`：链接、描述、Beta、400/800px 面板、桌面浮层、移动抽屉和 Home 对应的色值。
- `scripts/sync-home-navigation.cjs`：从独立 Home 仓库导入配置、文案及 React 图标几何；后续用同一脚本再生成，禁止手改生成的 Vue 图标组件。
- `docs_source/.vitepress/theme/index.ts`：使用新版 SiteNavigation 主题插槽。
- `docs_source/.vitepress/theme/composables/use-auth.ts`：接收图片白名单和组织角色；登录失败维持匿名，移除虚构内部账号。
- `docs_source/.vitepress/theme/login.vue`：Dashboard、Billing、Settings、Guide 和退出菜单；Home 图标；组织普通成员隐藏 Billing；登录返回当前文档，账号入口进入有效的 /platform URL；260px账号菜单、16px图标、32px中性头像和深浅色按 Home 样式校对，去除旧字母头像蓝色边框。
- `docs_source/en/config.ts`、`zh/config.ts`：停用旧 themeConfig.nav，保留文档侧栏和 Integrations 总览。
- 本 SDD。之前新增的 Integrations 中英文目录与 .gitignore 规则保持。

数据/API：没有服务端接口或数据模型变更。导航只读取已有 `/api/frontend/public/static-data`、`/api/user/info`；账号类型和 role 使用已有数据字段。Docs DEV 的缺省图片灰度100、Video=true，生产缺省0/false；显式运行配置优先。图片必须登录；Agents/Materials 使用 Home 的内部账号门槛，组织不显示 Studio Agents；订阅价格入口继续公开。

控制流：VitePress Layout 插槽 → useNavigation → 可见配置 → 桌面或移动导航。1280px 起桌面菜单，较窄视口显示单个菜单按钮；400px 单列、800px 双列，保留16px视口余量。Studio 底部左对齐，其余居中；一次打开一个面板。路由/语言变化、外部点击及 Escape 关闭；键盘可进入面板、移动抽屉锁滚动并恢复焦点。API Endpoints 发出原有 endpoints 事件并打开已有抽屉。文档链接按语言切为 /docs/ 或 /docs/zh/；主站入口用完整 zenmux.ai URL 导航，避免 VitePress 将控制台链接解析为文档 404。移动 Resources/Products 保留与 Home 相同的页脚入口。

边界：匿名或接口失败不会伪装成内部用户；显式关闭开关覆盖开发预览；组织灰度使用用户 accountId，空/无数字 ID 与 Home 保持同一判断。账号 Billing 沿用个人账号和组织 admin 条件。生成图标与运行配置分开维护，更新 Home 时运行同步脚本后校对 Vue 层。

验证结果：6 个变动 Vue SFC 的脚本/模板编译及变动脚本/导航 TypeScript 严格检查通过；没有添加依赖或使用生产构建代替检查。28 种开发/生产账号/运行配置组合调用真实 Next/Docs hook，对比 Home Access + 配置全部一致；三端配置/文案字节一致。临时 VitePress 实际页面与只读接口夹具通过：1280/1366/1440/1470px 的400/800宽度、Studio左对齐、视口余量与说明无溢出；1100/600/390px 的单个菜单、400/maxviewport左侧抽屉、滚动锁和 Escape/焦点恢复；账号可见性、图标尺寸/颜色、Beta、中文链接与账号文案；API Endpoints 打开原抽屉；登录失败显示免费试用且无内部入口。主题补充验证通过：Light/Dark 显式模式、System 在 OS 明暗变化时切换并保留 auto、桌面/移动选中态、主题按钮断点和 Escape 焦点恢复。没有页面运行时错误。18个导航、5个账号、6个控制/主题图标的 SVG 几何均与 Home 实际来源组件一致；Home/Next的10个浅/深色导航和账号颜色token一致，实际Docs页面验证了账号260px宽度、中性头像、16px图标及深色说明色值。图标生成来源保持 Home 原始组件；完整业务登录、账号切换和工作台生成仍由用户手动验收。

发布/兼容：只修改源文件，未构建 docs/ 发布目录或推送上线。新版主题与两语言 nav 配置同批发布，无迁移；若回退，需要一起恢复旧 nav 配置与主题插槽，避免出现双导航或无菜单。没有待确认项。


## 2026-11-06 顶栏排版、定位与原有字体策略

背景：新版导航继承VitePress正文Inter和旧顶栏定位。Home原有规则是首页PT Sans、内页系统字体并作文字视觉补偿；Docs应使用内页规则。旧200px搜索框、20px外边距、sidebar顶栏绝对定位及语言组件留白也改变菜单可用空间。

目标与影响文件：`docs_source/.vitepress/theme/navigation/navigation.css` 的顶栏、独立浮层和抽屉显式使用Home内页/Next的系统字体；顶栏基础14/22px，桌面菜单16px/16px、400字重、-.02em字距、85%字宽。`SiteNavigation.vue` 在桌面button/a文字上增加标签span，对应CSS仅缩放文字高度至96%；本 SDD。

控制流与边界：保留56px高度、1280/1440断点、20/28px菜单间距、400/800px面板。桌面内边距24px、窄屏16px、logo89×40px、操作区gap8px；搜索继续使用32px图标入口和原搜索功能；1280–1439px菜单在logo与操作区之间居中，1440px起相对全宽顶栏居中；主题触发图标18px、选项16px。覆盖VitePress scoped样式和既有!important规则。content-body使用静态定位，避免全宽居中错误地落在右侧操作区内。正文、tabs、侧栏、搜索弹层、导航配置、路由、权限和API不变；字体补偿只作用于桌面顶层标签。

验证计划：真实临时VitePress页面对比Home内页/Next在1280/1366/1440/1470px的逐项菜单文字和几何；检查首页PT Sans视觉接近程度、390px顶栏/抽屉、独立400/800px面板字体与溢出。6个变动SFC及导航脚本严格检查、diff --check；不运行生产build或修改docs发布产物。

发布与兼容：随导航样式发布，无数据迁移；回退字体补偿时同时移除桌面label span规则。没有待确认项。

实际验证：6个变动Vue SFC的脚本/模板编译与导航TypeScript严格检查通过。实际VitePress页面在1280/1366/1440/1470px与Home内页/Next的逐项菜单字号、行高、字距、字重、拉伸、标签缩放、宽度、起点和logo坐标一致；1440px匿名菜单宽551.875px。400/800px独立下拉实测系统字体且无文字溢出；390px顶栏无溢出、菜单与抽屉可开关、抽屉保持系统字体。相关文件diff --check通过。仅使用只读业务夹具，未生成发布产物或修改真实账号。

## 2026-11-09 Docs 下拉菜单主题与图标可见性

背景：实际/docs页面在深色模式下Resources面板仍为rgb(255,255,255)，面板、入口和标题使用写死的黑色；图标与说明则已读取深色token，图标rgba(255,255,255,0.3)叠到白底后不可见。原有同步脚本保留了Home SVG几何，但Vue样式将Home的主题化bg-white/text-black类误译为固定#fff/#000。Home的white/black由Tailwind映射到主题变量，因此不能按字面固定颜色。

目标：Docs全部下拉菜单和移动菜单在浅色、深色、跟随系统及运行中切换主题时，与Home保持相同的面板、入口、说明、图标和hover颜色；保证图标可见且几何一致。非目标：改变字号/字体、菜单内容、账号权限、链接、浮层定位、400/800px宽度、登录流程或数据/API。

影响文件：仅`docs_source/.vitepress/theme/navigation/navigation.css`与本SDD。增加局部--docs-navigation-foreground（浅色#000/深色#ffffffe6，与Home text-black实际颜色一致），用于面板、入口和标题；面板背景改为现有--zm-bg-primary（浅色#fff/深色#1a1a1a）。原有边框、图标、说明和悬停token不变。没有修改生成图标、Vue组件或导航配置。

控制流：VitePress将解析后的主题落实为html.dark → 根级主题变量更新 → Teleport到body的桌面面板与移动面板继承同一组颜色。普通桌面面板读主题背景；移动面板保持透明并展示在主题化抽屉上。图标SVG的currentColor继续读取现有--docs-navigation-icon。显式Light/Dark与System沿用已有useNavigationTheme/Head逻辑。无API或数据模型变化。

边界与验证：只读账号夹具覆盖英文/中文、匿名/内部账号、浅/深主题；1470/1280px逐一打开全部可见下拉，检查400/800px宽度、16px视口余量、文本/说明/图标色、16px图标尺寸与非空几何、hover、Escape及焦点恢复；1024/390px展开移动菜单，检查全部图标、透明面板与抽屉背景、无顶部横向溢出。另在Resources面板保持打开时切换OS明暗（System/auto）并手动选择Dark/Light，颜色即时更新。

实际结果：修复前repro在Dark Resources白色背景断言上失败；修复后面板#1a1a1a、文字rgba(255,255,255,0.9)、图标rgba(255,255,255,0.3)、边框#333，与Home实际样式一致。真实本地VitePress回归全部通过，最终浅深截图已检查。29个图标（18导航、5账号、6控制）与Home来源组件导出的SVG节点/属性/路径逐项一致；config.ts、10语言text.ts字节一致，没有缺失来源图标。6个相关Vue SFC的脚本/模板编译和导航TypeScript严格检查通过，相关文件diff --check通过。临时脚本/截图位于/tmp/zenmux-doc-navigation-20261109/，仅使用只读账号/API夹具，未修改真实账号或生成发布产物。

发布与兼容：随Docs导航CSS发布，无迁移；回退局部foreground变量和三处颜色声明即可。既有文档开发服务5173继续运行，未运行生产构建或推送上线。没有待确认项。

## 2026-11-09 Docs 导航图标采用独立 Vue 组件

背景：Docs 原有图标库按每个图标一个 .vue 文件组织。新版导航曾用 SVG 树数据统一渲染，搜索/语言使用生成的 CSS mask；用户要求沿用独立 Vue 图标组件。搜索14px旧图案、语言18px的视觉问题已校对为Home图形与16px，组织方式调整后保持。

目标与范围：scripts/sync-home-navigation.cjs 将 Home 实际 React 图标静态渲染为31个独立 theme/icons/*.vue，包含18导航、5账号、6菜单/主题和2顶栏图标。复用9个已有文件的路径及公开默认宽高，补齐22个缺失文件；几何严格取 Home。navigation/icons.ts 只保留名称到 Vue 组件的 import/映射，NavigationIcon.vue 选择实际组件，删除SVG数据树渲染。新增 HeaderIcons.vue，将 IconHeaderSearch.vue/Web.vue 放入原 VitePress 按钮的图标占位；index.ts 注册该组件，navigation.css 仅对组件占位移除mask并保持16px尺寸/颜色。移除上一版生成的header-icons.css。不修改Home/Next、导航配置/文案、业务权限、登录流程或搜索功能，无API/数据模型变化。

生成与来源：脚本从Home导航映射、账号/主题实际组件，以及 header.tsx 内联搜索SVG读取图形；通过已有esbuild/React/cheerio输出带template/svg和默认export的单组件SFC。已有Vue组件的默认width/height保持，以兼容其他使用者；调用者的$attrs继续传给SVG。IconHeaderSearch单独命名，避免替换原IconSearch并改变文档移动搜索等其他消费者。缺失或空图标报错；以后用同一脚本生成，不手改生成组件。

控制流：配置icon名称 → icons.ts导入的独立Vue组件 → NavigationIcon动态component → 内联SVG。顶栏HeaderIcons在mounted时找到现有搜索/语言占位，用Teleport渲染单个Vue图标；页面/语言路由变化后nextTick重新获取占位，卸载时清理占位class。原VitePress按钮及事件、焦点、弹层、快捷键和语言链接继续负责交互。主题currentColor、400/800px面板、16px菜单图标、18px主题触发图标、32px按钮与既有字体不变。

边界与兼容：首屏组件挂载前可使用VitePress既有占位，挂载后只渲染Vue图标且mask关闭。语言在窄屏原有隐藏规则不变；文档内部跳转与中英文切换不产生重复SVG。SVG数据模块与header-icons.css不再参与运行时；没有独立图标网络请求和新依赖。31个Vue文件、名称映射、HeaderIcons注册与CSS同批发布，无迁移。

验证计划：31个生成SFC及导航/账号SFC的模板/脚本编译与导航严格TypeScript检查；比较生成前后的SVG属性/节点/路径，忽略兼容的默认宽高；生成器语法及重复运行一致性。实际5173页面验证浅深、中英文、1470/960/800/390px图标颜色/尺寸/唯一SVG、语言菜单与实际语言路由切换、搜索打开/Escape关闭/快捷键、桌面和移动导航/账号图标；确认Home/Next未改、配置/文案未改，不运行生产build。

实际结果：31个生成Vue图标的SVG节点、属性、路径与转换前Home来源一致，$attrs保留；38个相关Vue SFC编译及导航严格TypeScript检查通过。16种实际文档页面/主题/屏宽组合验证了唯一SVG、16px尺寸、主题颜色、搜索弹层和语言链接；匿名/内部夹具分别完成实际中英文切换，图标持续只有一个SVG，搜索快捷键、390px移动菜单/Escape及账号5个16px图标通过。浅深截图已检查，转换前后视觉保持一致。Vue生成重复运行一致，旧header-icons.css已删除，配置/文案字节未改，38个修改文件空白检查通过；文件清单与临时只读验证位于 /tmp/zenmux-doc-vue-icons-20261109/。没有运行生产build或部署。

发布与兼容：仅源代码与生成Vue组件，无待确认项。


## 2026-11-09 右侧操作区间距与颜色

背景：32px搜索按钮仍继承VitePress搜索图标的margin-right:8px和top:1px。按钮盒之间虽然为8px间隔，搜索图形却向左偏4px、向下偏1px，造成与主题/语言图标的视觉间距不一致。959px以下旧custom.css还给login-button增加20px左外边距；已登录头像也有额外10px左外边距。深色CTA固定#f2f2f2/hover #ccc与Home和Next的白色90%/80%色值不同。

实现：仅在 theme/navigation/navigation.css 清零搜索图标位置/外边距，将语言触发按钮所有断点的padding归零并居中（768px时旧padding曾使图标右偏4px）、用现有主题token补齐搜索hover、沿用Home/Next语言按钮的浅色#f5f5f5/深色#333 hover；强化login-button margin:0覆盖旧窄屏规则，清零顶栏头像margin-left，保持32px按钮、8px间隔、16px搜索/语言图标和18px主题图标。theme/login.vue明确浅色CTA为#000/#fff，深色为#ffffffe6/#000，hover为#ffffffcc/#000。既有字体、按钮内边距、文案、图标组件、导航配置和交互不变，无API/数据模型变化。

控制流与边界：仍由VitePress搜索/语言按钮与独立Vue图标负责交互，现有登录状态决定CTA或Dashboard/头像；仅覆盖顶栏样式，不影响文档搜索弹层或其它头像。保留原断点和移动菜单位置。源样式同批发布，无迁移；回退局部声明即可。

验证结果：现有5173浅深主题1470/1280/1024/768/390px均通过CTA原字体/14px字号/32px高度/103.8125px英文宽度、普通与hover颜色检查。可见搜索/主题/语言图标实际SVG与按钮中心完全一致，语言至CTA间隔8px。1470/768/390px浅深已登录菜单通过Dashboard/头像间隔、头像外边距和账号5个图标检查；保留桌面32px/移动40px头像触发区。搜索打开/Escape、语言菜单、实际Light/Dark选择与System的Light→Dark→Light均通过，无页面运行时错误。38个相关Vue SFC编译和严格TypeScript检查、定向空白检查通过；最终浅深截图已检查。临时只读验证位于 /tmp/zenmux-header-actions-20261109/，没有修改真实账号、运行生产build或部署。


## 2026-11-09 下拉菜单共用面板过渡

背景：在 Products、Analytics 等桌面菜单之间切换时，各自浮层的退场与进场同时执行，截图中出现两个独立面板叠加。目标是切换期间保持同一个外框，连续调整尺寸和位置后显示目标内容。移动抽屉、菜单权限、链接、图标、字体、配色与顶栏布局沿用原实现；无 API、数据模型或认证流程变化。

影响文件：`docs_source/.vitepress/theme/navigation/SiteNavigation.vue` 复用现有单一 Teleport 外框并测量内容；`NavigationPanel.vue` 增加 sharedSurface 内容模式；`navigation.css` 为外框添加尺寸与位置过渡及键盘/减少动态效果覆盖；本 SDD。

控制流：首次悬停等待 100ms；已打开面板时切换菜单立即更新内容。根据目标内容测量 400px 单列或 800px 双列宽度和实际高度，外框用 450ms cubic-bezier(.25,.8,.25,1) 过渡 left/top/width/height。内容在目标宽度排版，使用 250ms 透明度过渡、80ms 延迟，不缩放文字或图标，不保留第二个退场内容层。快速再次悬停从外框当前尺寸继续过渡，取消上一内容动画。

边界：视口左右保留 16px；Studio 继续与触发器左侧对齐，其余面板居中，竖向空间允许时向上翻转。内容或触发器尺寸改变后重新测量；移动到面板取消关闭计时，离开等待 150ms。Escape、外部点击、路由/语言变化及低于 1280px 关闭；键盘打开立即定位并进入首个链接，Escape 恢复触发器焦点。系统减少动态效果时取消尺寸与内容动画。共享模式只用于桌面，移动内容继续使用原有模式。

验证：临时浏览器夹具打包本仓库实际导航组件，仅模拟原有导航状态读取。Home/Next 的 HEAD 版本逐帧复现同时出现两个浮层；修改后三端切换全过程仅一个可见外框，DOM 身份在连续切换时一致，400/800px 之间存在连续中间尺寸，最终尺寸和内容匹配。每端连续六次快速切换、键盘立即定位、Escape/外部点击关闭、减少动态效果和降至 1024px 的断点关闭通过。另有三端共 15 组条件覆盖 1280/1366/1470px、中英德三语言、浅深主题及内部入口过滤；检查全内容高度、视口边距、既有图标、进入面板、Tab 和焦点恢复，并覆盖 DPR=2 的 Mac 屏幕。测量使用浏览器实际边框宽度，兼容 0.5px 边框在不同像素密度下的取整，避免内容裁切。夹具未验证真实登录/业务页面流程。Docs 的实际 Vue SFC 经已安装的 compiler-sfc 编译并在浏览器中执行；仓库没有独立 vue-tsc/tsconfig 检查命令，未运行生产构建。 临时脚本、帧数据与截图位于 /tmp/zenmux-shared-navigation-20261109/，未增加仓库 e2e 用例。

发布与回退：三个站点各自随前端发布，无迁移或依赖新增。回退时同时恢复桌面触发逻辑和面板外框样式，避免共享内容模式失去容器。没有待确认项。


2026-11-09 动画节奏校对：用户反馈 180ms 的外框过渡速度过快。将三端外框统一为 300ms，并降低缓动曲线前段的速度；内容淡入改为 200ms、延迟 60ms，使外框先开始调整后内容再显示。仅更新动画参数；4px 顶部间距、最终定位、400/800px 宽度、悬停计时及键盘/减少动态效果分支保持原值。

节奏验证：实际导航组件逐帧检查三端外框的 CSS Transition 均为 300ms、缓动曲线相同，内容动画为 200ms/60ms；中段仍存在明显尺寸变化，最终定位仍为触发器下方 4px 并保持原水平对齐。快速连续切换仍只有一个外框和一组内容，键盘及减少动态效果即时切换。临时检查位于 /tmp/zenmux-navigation-motion-20261109/。


2026-11-09 下拉面板顶部按设计校正：用户明确面板应从 56px 导航栏顶部向下 48px 开始，顶部在导航底边上方 8px。将默认 top 和实际定位改为导航触发器顶部 +48px，取代原先按钮底部 +4px（即导航顶部 +60px）。公告等区域使导航栏下移时，面板随触发器同步下移。水平对齐、400/800px 宽度、300ms 外框/200ms 内容动画、键盘和减少动态效果分支均保持原值。空间不足时沿用原有向上翻转规则。

顶部验证：三端实际组件的 9 组条件、36 个菜单检查通过，覆盖 1280/1366/1470px、中英德文、浅深主题、DPR=1/2 和 40px 上方公告偏移。各菜单最终相对导航顶部为 48px，覆盖导航底部 8px；水平对齐与面板宽度符合原规则，鼠标进入面板、键盘打开和减少动态效果通过。记录位于 /tmp/zenmux-navigation-top48-20261109/。

2026-11-09 首次悬停与切换节奏修正：面板从默认 left=16px、height=0 到首次测量结果时，几何过渡已经启用，导致首次打开横向滑入；关闭后保留旧位置也会影响下次打开。Home/Next 的 NavigationPopover 和 Docs 的 SiteNavigation 增加本次打开的 positioned 状态：关闭时复位，打开时先无几何动画应用测量值，下一帧读取面板布局确认目标样式已生效后再启用过渡。切换菜单保持 positioned，继续复用同一外框；关闭、重开或切换时取消待执行的初始化帧，避免旧回调影响当前面板。此修正不改变 48px 顶部定位、400/800px 宽度、水平对齐、入口及移动端流程；无 API 或数据模型变化。

当前外框位置/尺寸过渡统一为 450ms cubic-bezier(.25,.8,.25,1)，内容淡入为 250ms、延迟 80ms。键盘与减少动态效果模式继续取消动画。影响文件为 Home/Next 的 src/components/Navigation/NavigationPopover.tsx、Docs 的 docs_source/.vitepress/theme/navigation/SiteNavigation.vue 和 navigation.css，以及三端本 SDD。回退时一并回退初始化状态、初始化帧清理和动效参数，避免只改时长仍保留首次横向滑入。

验证：临时夹具直接打包三端实际导航组件，修改前均逐帧复现首次横向移动约 365px；修复后三端共 9 组条件（1280/1366/1470px、中英德文、浅深主题、DPR=1/2）首次打开与关闭后切换入口重开的横向位移为 0，开场无几何过渡，尺寸和 top=48px 在首个可见帧正确。连续打开时切换使用同一 DOM 外框，外框过渡 450ms，内容 250ms/80ms，约 300ms 时仍存在中间尺寸。键盘打开与首个链接焦点、Escape 关闭、减少动态效果通过，无浏览器运行时错误。脚本与逐帧结果位于 /tmp/zenmux-navigation-entry-20261109/；未新增仓库 e2e 用例。Next 完整 typecheck 通过；Home 定向 ESLint 通过，全量源码检查仍为已接受的 4,273 条历史诊断，新增/变化为 0、导航文件无诊断。

补充验证：三端各连续 6 次快速悬停切换（每端采样 24 帧），全过程仅一个外框和一组内容，保留连续中间尺寸；最终宽度 800px，外部点击正常关闭。恢复既有 Home 8000 服务后，在实际首页 1366px/DPR=2 下复测：首次与关闭后重开的横向位移均为 0，切换过渡 450ms，首个可见帧 top=48px、宽度 400px，双列最终宽度 800px。实际页记录为 /tmp/zenmux-navigation-entry-20261109/home-live.json，快速切换记录为 rapid-results.json。Home 原服务保留运行，没有运行生产构建或新增应用开发服务。

2026-11-10 GitHub 入口恢复：按线上截图恢复顶部搜索与主题切换之间的 GitHub 链接，使用 Home/Next 既有 IconGithub 线条图标；Docs 通过 sync-home-navigation.cjs 生成对应的独立 IconGithub.vue，并隐藏原 VitePress 社交图标以避免重复。三端链接指向 https://github.com/ZenMux/zenmux-doc，在新标签打开，保留 noopener/noreferrer 和 GitHub 可访问名称。桌面按钮为 32×32px、图标为 18×18px，使用主题语义颜色，768px 以下沿用辅助入口隐藏规则。没有 API、权限或数据模型变化。

GitHub 验证：Home/Docs 实际开发页面、Next 实际 HeaderActions 组件夹具完成浅/深主题共 6 组桌面检查和 3 组移动端检查。三端 SVG path 完全一致，点击区域 32×32px、图标 18×18px，搜索—GitHub—主题的顺序与 8px 按钮间隔通过；键盘可聚焦并在新标签打开正确地址，opener 为 null。768px 以下沿用隐藏辅助按钮的规则。Home 原有 API 请求偶发 AxiosError 单独记录，不作为此链接行为的断言。Next 完整 typecheck、Home header 定向 ESLint 通过。临时 Vitest/Playwright 用例和结果保存于 /tmp/zenmux-doc-precommit-20261110/，未新增仓库 e2e 用例；原 Home 开发服务恢复并保留运行。

2026-11-10 Docs 提交前检查：仓库未配置 tsconfig/typecheck 或 vue-tsc，使用临时 vue-tsc 3.1.0、TypeScript 5.9.3 和缺失的第三方声明（@types/nprogress、@types/markdown-it-container）执行全量严格检查，显式覆盖隐藏 .vitepress 下的 TS/MTS/Vue，ES2022、Bundler 模块解析并使用项目实际 Vite client 声明；没有修改项目依赖。与 HEAD 对照后发现 6 条已有诊断：config.mts 中 sitemap lang 的可选类型不符合 VitePress LinkItem，两个 Markdown 容器 render 的 tokens/idx 缺少确定类型，breadcrumb.vue 将可选的组名加入 string[]。为满足提交前规则，lang 类型与 VitePress 契约一致，render tokens 使用 VitePress 导出的 MarkdownRenderer 类型，缺失组名使用空字符串默认值。当前完整 vue-tsc 检查通过；config.mts 修改前后的去类型 JS 完全一致，82 个中英文侧栏分组均有字符串组名，现有页面行为不变。共 40 个变更 Vue SFC 编译检查通过，中英文集成总览的相对 Markdown 链接全部存在，generator 语法检查和 git diff --check 通过。英文文章目录层级 [2,3] 恢复原配置。额外受影响文件是 docs_source/.vitepress/config.mts 和 theme/breadcrumb.vue；无需数据迁移或发布配置调整。


## 2026-11-10 浏览器垂直标签栏下的桌面导航

背景：浏览器垂直侧栏缩减页面内容宽度，用户截图中的可用宽度约 1128px；Header 和菜单 CSS 的 1280px 双重门槛使菜单提前折叠。临时浏览器复现在三端该宽度下均无法看到桌面菜单。

目标与实现：三端桌面菜单、移动触发器和抽屉关闭判断统一到 1100px；Home 继续观察顶栏 clientWidth，Next/Docs 继续按视口媒体查询。Home/Next 在 1100–1279px 使用 16px 三列间距、1280–1439px 使用 24px；菜单自身保持 20px 间距，1440px 以上保持既有居中与 28px 间距。Docs 的移动端排序媒体查询同步为 max-width:1099px，防止桌面菜单在右侧操作区之后。低于 1100px 沿用现有抽屉；从抽屉切回桌面立即关闭，之后再次缩窄不自动打开。

影响文件：docs_source/.vitepress/theme/navigation/SiteNavigation.vue 和 navigation.css。本 SDD 记录当前断点与验证。没有 API、数据、权限、路由或字体族变化；下拉面板仍为导航顶部 +48px、单列400px/双列800px，既有动画不变。

验证计划：实际 Header 组件夹具覆盖 1100/1128/1200/1280/1366/1440px、中英文及德语长文案、登录前后、内部成员全量入口；实际 Docs 开发页面覆盖中英文登录前后。检查菜单可见、Logo/操作区无重叠、无横向溢出；1099/375px 检查折叠、抽屉打开与恢复桌面后关闭。保留 48px 和400/800px面板几何。运行临时 Vitest/Playwright 回归、各仓库完整类型检查和 diff --check；不运行生产构建。

发布与兼容：各站点独立发布导航；无需迁移，旧链接及登录流程不变。回退时一并还原所有 CSS 与 JS 断点，避免只改显示阈值导致抽屉残留。没有待确认项。

验证结果：临时 Vitest 的两项 Playwright 回归通过；Home/Next 实际 Header 布局与导航组件夹具共72组、Docs实际开发页面24组，共96组桌面布局均可见且与Logo/操作区无重叠、无横向溢出。Home/Next覆盖中英德与登录前后，Docs覆盖中英文与登录前后；三端的1099/375px抽屉开关、扩窗至1128px关闭共12次转换通过，Studio顶部48px/宽400px、Products宽800px通过。组件夹具模拟账号、静态配置和部分外围组件，Docs仅拦截只读账号/静态配置请求，不代表真实业务页面或登录流程验收。Next完整typecheck和Docs完整严格vue-tsc通过；Home完整源码检查与HEAD基线均4273条历史诊断，新增为0，沿用用户已接受历史错误的提交授权。临时脚本、几何结果和截图位于 /tmp/zenmux-header-width-20261110/；未新增仓库e2e用例。

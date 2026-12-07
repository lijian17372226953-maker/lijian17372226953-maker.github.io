/* =========================================================================
   李坚 · 个人学术主页内容（唯一内容源）
   -------------------------------------------------------------------------
   以后新增或修改内容，只改这个文件。
   index.html 里的列表只是“无脚本兜底快照”；改完后运行
       node tools/sync-fallback.js
   即可同步。开启 JavaScript 的浏览器会直接用本文件渲染，不跑脚本也会立即生效。

   publications（完整论文列表）字段：
     year      年份数字，如 2026
     role      first = 第一作者；co = 合作作者；corr = 通讯作者
     lang      en = 英文期刊；zh = 中文期刊
     authors   作者顺序。本人姓名用 <b></b> 包住；通讯作者写成 <b>李坚*</b>
     title     论文标题
     venue     期刊全名，必须与 journalMetrics 里的键完全一致
     detail    卷期页，如 "2026, 64: 5210616"；网络首发可写 "2026, 网络首发"
     doi       DOI，没有就留空 ""
     code      代码仓库完整 URL，没有就留空 ""

   journalMetrics（期刊分区 / 影响因子）：
     以期刊全名为键；cas=分区或核心收录，impact=影响因子，source=数据年份/来源。
     不确定的字段留空 ""，页面会自动隐藏。

   featured（首页成果轮播）：
     name / title / summary / points / image / cap / alt / doi / code
     image 与 cap 对应；points 建议 3 条；没有 DOI 或代码就留空 ""。

   more（“更多工作”卡片）：
     image / alt / venue / title / desc / doi

   图片目录：assets/figures/
     例如 "assets/figures/my-paper.jpg"。建议 JPG/PNG，宽度 1200–2000px，
     单张控制在 500KB 左右；轮播图建议 4:3 或 16:10，避免大段文字截图。
   ========================================================================= */

window.LJ = {
  "profile": {
    "name": "李坚",
    "nameEn": "LI JIAN",
    "email": "ts24160020a31ld@cumt.edu.cn",
    "github": "https://github.com/lijian17372226953-maker"
  },
  "directions": [
    {
      "no": "01",
      "mark": "wave",
      "title": "干涉相位滤波",
      "en": "Interferometric Phase Filtering",
      "desc": "面向低相干、密集条纹与复杂地形，研究多尺度 STFT、残差感知融合、圆方差迭代与 Goldstein 改进等方法。目标不只是把噪声压下去，更要在强噪声中守住条纹拓扑与相位细节。",
      "tags": [
        "多尺度 STFT",
        "残差点驱动",
        "圆方差迭代",
        "复数域融合"
      ]
    },
    {
      "no": "02",
      "mark": "grid",
      "title": "DS-InSAR 同质像元与相位连接",
      "en": "Homogeneous Pixels & Phase Linking",
      "desc": "从统计同质像元选取到相干矩阵估计，研究迭代置信区间检验、区域生长、分位数稳健统计与极化信息融合，为分布式散射体的相位恢复提供更可靠的输入。",
      "tags": [
        "同质像元",
        "置信区间",
        "区域生长",
        "相干矩阵"
      ]
    },
    {
      "no": "03",
      "mark": "terrain",
      "title": "矿区大梯度形变监测",
      "en": "Large-Gradient Mining Deformation",
      "desc": "针对开采沉陷引起的大梯度、不连续形变，结合 SBAS 基线策略、Farnebäck 光流与 LT-1 升降轨观测，开展二维与三维形变场反演、精度验证和效率优化。",
      "tags": [
        "SBAS-FOM",
        "稠密光流",
        "LT-1 三维形变",
        "开采沉陷"
      ]
    },
    {
      "no": "04",
      "mark": "unfold",
      "title": "相位解缠与跨传感器拓展",
      "en": "Phase Unwrapping & Beyond",
      "desc": "以滤波和相位连接得到的连续相位为基础，继续推进相位解缠研究；同时把稠密光流方法迁移到热红外煤田火区监测等跨传感器场景，检验方法的可迁移性。",
      "tags": [
        "相位解缠",
        "未来科学家",
        "热红外",
        "煤火监测"
      ]
    }
  ],
  "chain": [
    { "no": "01", "label": "相位滤波", "en": "Filtering" },
    { "no": "02", "label": "同质像元", "en": "Homogeneous Pixels" },
    { "no": "03", "label": "形变反演", "en": "Deformation" },
    { "no": "04", "label": "相位解缠", "en": "Unwrapping" }
  ],
  "featured": [
    {
      "id": "omc",
      "tag": "IEEE TGRS · 2026",
      "name": "OMC-STFT",
      "title": "An Adaptive Phase Filtering Method for InSAR Based on Optimal Magnitude Combination",
      "summary": "完全工作在复域的相位滤波方法：并行构造多组带宽不同的 STFT 候选，经重叠相加重建后，以局部相干能量最大为准则逐像素择优，免去经验性选窗。",
      "points": [
        "多带宽候选池 + 带宽相关重叠相加，逐像素选择最优滤波输出",
        "仿真数据 RMSE 最高降低 98.69%",
        "真实干涉图消除 98% 以上的相位残差点"
      ],
      "image": "assets/figures/omc-flow.jpg",
      "cap": "图 01　OMC-STFT 处理链：多带宽候选、重叠相加重构与逐像素优选（论文原图）",
      "alt": "OMC-STFT 方法流程图",
      "doi": "10.1109/TGRS.2026.3706355",
      "code": "https://github.com/lijian17372226953-maker/OMC-STFT"
    },
    {
      "id": "mefma",
      "tag": "IEEE JSTARS · 2026",
      "name": "MEFMA",
      "title": "A Multiscale Empirical Fringe-Manifold Adaptive Filtering Framework for Robust InSAR Phase Restoration",
      "summary": "把滤波组织成 V 循环式的多尺度分解与级联重构：Hoyer 稀疏度驱动的空频自适应算子与复梯度常相位平滑算子交替作用，在极低信噪比下兼顾去噪、细节保持与伪条纹抑制。",
      "points": [
        "V 循环式相位分解与级联重构框架",
        "Hoyer 稀疏度驱动空频自适应 + 复梯度常相位平滑",
        "玛多地震、土耳其地震与 Etna 火山数据上 SSIM / RMSE 优于对比方法"
      ],
      "image": "assets/figures/mefma-framework.jpg",
      "cap": "图 02　MEFMA 的 V 循环分解—重构结构（论文原图）",
      "alt": "MEFMA 框架结构图",
      "doi": "10.1109/JSTARS.2026.3715361",
      "code": "https://github.com/lijian17372226953-maker/MEFMA"
    },
    {
      "id": "qec",
      "tag": "测绘学报 · 2026",
      "name": "QEC-CVIF",
      "title": "顾及频域量化误差补偿的圆方差迭代干涉相位滤波算法",
      "summary": "构建圆方差加权的非线性迭代演化模型：噪声区获得较大更新步长，结构区趋于保留；迭代结束后用瞬时频率补偿修正像素级相位阶跃。",
      "points": [
        "方向统计学的圆方差作为迭代步长控制权重",
        "瞬时频率补偿修复频域量化导致的相位阶跃",
        "仿真覆盖 cone / peaks / ramp 等拓扑，真实数据取自玛多地震、Etna 火山与 Aykol 地震"
      ],
      "image": "assets/figures/qec-metrics.jpg",
      "cap": "图 03　绝对误差区间内的像元占比对比（论文原图）",
      "alt": "QEC-CVIF 绝对误差区间统计图",
      "doi": "10.11947/j.AGCS.2026.20260108",
      "code": "https://github.com/lijian17372226953-maker/QEC-CVIF-"
    },
    {
      "id": "grsl",
      "tag": "IEEE GRSL · 2026",
      "name": "Residue-Aware Fusion",
      "title": "Robust Fringe Pattern Recovery in InSAR via Residue-Aware Multiscale Soft Fusion",
      "summary": "强失相干下，NL-InSAR、InSAR-BM3D 一类协同滤波常因块匹配失效产生块状伪影。该工作用无参数的残差感知局部能量度量跨尺度刻画条纹拓扑，再在复域做双通道软融合。",
      "points": [
        "无参数残差感知能量度量，避免依赖经验阈值",
        "跨尺度刻画条纹拓扑，抑制块匹配失败造成的伪不连续",
        "复域双通道软融合输出连续条纹"
      ],
      "image": "assets/figures/grsl-compare.jpg",
      "cap": "图 04　Etna 区域真实干涉图上的滤波对比（论文原图）",
      "alt": "残差感知多尺度软融合滤波对比图",
      "doi": "10.1109/LGRS.2026.3695889",
      "code": ""
    },
    {
      "id": "region",
      "tag": "遥感学报 · 2026",
      "name": "Region Growing",
      "title": "融合区域生长的动态同质像元选取算法",
      "summary": "以种子点为生长中心，在 Gamma 检验约束下动态扩展同质像元集，使窗口形状随局部地物边界自适应变化，而不必预先设定固定大小。",
      "points": [
        "以种子邻域为生长空间，自适应确定同质像元集",
        "Gamma 检验控制生长门限，兼顾样本密度与纯度",
        "为低相干区的相干矩阵估计提供更稳健的样本"
      ],
      "image": "assets/figures/homog-region-flow.jpg",
      "cap": "图 05　区域生长动态同质像元选取流程（论文原图）",
      "alt": "区域生长动态同质像元选取示意",
      "doi": "",
      "code": ""
    }
  ],
  "more": [
    {
      "image": "assets/figures/homog-ci-flow.jpg",
      "alt": "迭代置信区间同质像元选取流程",
      "venue": "Remote Sensing Letters · 2026",
      "title": "迭代置信区间检验的同质像元优化选取",
      "desc": "让置信区间随分析窗口内的地物差异自适应收缩，替代固定阈值。",
      "doi": "10.1080/2150704X.2026.2616616",
      "role": "第一作者"
    },
    {
      "image": "assets/figures/sparrow-model.jpg",
      "alt": "开采沉陷三维形变盆地图",
      "venue": "测绘科学 · 2025",
      "title": "改进麻雀算法的地下开采参数反演",
      "desc": "海星优化与混沌扰动改进 SSA，以概率积分法连接地表形变与采空区参数。",
      "doi": "10.16251/j.cnki.1009-2307.2025.11.13",
      "role": "第一作者"
    }
  ],
  "publications": [
    /*
    // ===== 新增论文示例：复制下面这段，去掉注释，放到数组最前面 =====
    {
      "year": 2026,
      "role": "first",              // first=第一作者；co=合作作者；corr=通讯作者
      "lang": "en",                 // en=英文期刊；zh=中文期刊
      "authors": "<b>Li J.</b>, Fan H., Zhang X.",  // 本人姓名用 <b></b> 包住
      "title": "Paper title here",
      "venue": "IEEE Transactions on Geoscience and Remote Sensing",
      "detail": "2026, 64: 1234567", // 卷(期): 页码；网络首发写 "2026, 网络首发"
      "doi": "10.1109/TGRS.2026.xxxxxxx", // 没有 DOI 就留空 ""
      "code": "https://github.com/lijian17372226953-maker/REPO" // 没有代码就留空 ""
    },
    // ===== 示例结束 =====
    */
    {
      "year": 2025,
      "role": "first",
      "lang": "zh",
      "authors": "<b>李坚</b>, 范洪冬, 黄海, 等.",
      "title": "反演地下开采区特征参数的改进麻雀算法研究",
      "venue": "测绘科学",
      "detail": "2025, 50(11): 112–123",
      "doi": "10.16251/j.cnki.1009-2307.2025.11.13",
      "code": ""
    },
    {
      "year": 2026,
      "role": "first",
      "lang": "en",
      "authors": "<b>Li J.</b>, Zhang X., Fan H., Liu Z., Yuan Y.",
      "title": "An optimization method for homogeneous pixels based on iterative confidence interval testing",
      "venue": "Remote Sensing Letters",
      "detail": "2026, 17(2): 225–237",
      "doi": "10.1080/2150704X.2026.2616616",
      "code": ""
    },
    {
      "year": 2026,
      "role": "first",
      "lang": "en",
      "authors": "<b>Li J.</b>, Fan H., Teng Y., Huang H.",
      "title": "Robust Fringe Pattern Recovery in InSAR via Residue-Aware Multiscale Soft Fusion",
      "venue": "IEEE Geoscience and Remote Sensing Letters",
      "detail": "2026, 23: 3502005",
      "doi": "10.1109/LGRS.2026.3695889",
      "code": ""
    },
    {
      "year": 2026,
      "role": "first",
      "lang": "en",
      "authors": "<b>Li J.</b>, Fan H., Tian Z., Du S., Huang H.",
      "title": "OMC-STFT: An Adaptive Phase Filtering Method for InSAR Based on Optimal Magnitude Combination",
      "venue": "IEEE Transactions on Geoscience and Remote Sensing",
      "detail": "2026, 64: 5210616",
      "doi": "10.1109/TGRS.2026.3706355",
      "code": "https://github.com/lijian17372226953-maker/OMC-STFT"
    },
    {
      "year": 2026,
      "role": "first",
      "lang": "en",
      "authors": "<b>Li J.</b>, Fan H., Zhuang H., Yeerdingdala Y., Du S.",
      "title": "MEFMA: A Multiscale Empirical Fringe-Manifold Adaptive Filtering Framework for Robust InSAR Phase Restoration",
      "venue": "IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing",
      "detail": "2026, 19: 24910",
      "doi": "10.1109/JSTARS.2026.3715361",
      "code": "https://github.com/lijian17372226953-maker/MEFMA"
    },
    {
      "year": 2026,
      "role": "first",
      "lang": "zh",
      "authors": "<b>李坚</b>, 范洪冬, 高晓雄, 等.",
      "title": "顾及频域量化误差补偿的圆方差迭代干涉相位滤波算法",
      "venue": "测绘学报",
      "detail": "2026, 55(10)",
      "doi": "10.11947/j.AGCS.2026.20260108",
      "code": "https://github.com/lijian17372226953-maker/QEC-CVIF-"
    },
    {
      "year": 2026,
      "role": "first",
      "lang": "zh",
      "authors": "<b>李坚</b>, 范洪冬, 高晓雄, 滕仰俊.",
      "title": "一种多尺度最优窗选择与多锥窗融合的改进 Goldstein 干涉相位滤波方法",
      "venue": "武汉大学学报（信息科学版）",
      "detail": "2026, 网络首发",
      "doi": "10.13203/j.whugis20260013",
      "code": ""
    },
    {
      "year": 2026,
      "role": "first",
      "lang": "zh",
      "authors": "<b>李坚</b>, 范洪冬, 田泽明, 王俊.",
      "title": "融合区域生长的动态同质像元选取算法",
      "venue": "遥感学报",
      "detail": "2026, 30(4): 880–893",
      "doi": "",
      "code": ""
    },
    {
      "year": 2026,
      "role": "co",
      "lang": "en",
      "authors": "Tian Z., Fan H., <b>Li J.</b>",
      "title": "Quantile-based homogeneity selection and similarity-weighted robust coherence matrix for distributed scatterer interferometry in mining deformation monitoring",
      "venue": "International Journal of Applied Earth Observation and Geoinformation",
      "detail": "2026: 105638",
      "doi": "10.1016/j.jag.2026.105638",
      "code": ""
    },
    {
      "year": 2026,
      "role": "co",
      "lang": "en",
      "authors": "Tian Z., Fan H., <b>Li J.</b>, Tan Z.",
      "title": "Homogeneity-Linking-Based Polarimetric Coherence Matrix Formation and Regularization Strategy for Distributed Scatterer Interferometry",
      "venue": "IEEE Transactions on Geoscience and Remote Sensing",
      "detail": "2026, 64: 5100715",
      "doi": "10.1109/TGRS.2026.3656504",
      "code": ""
    },
    {
      "year": 2026,
      "role": "co",
      "lang": "en",
      "authors": "Yuan Y., Zhang H., <b>Li J.</b>, Feng J.",
      "title": "An enhanced phase linking method for DS-InSAR land subsidence monitoring",
      "venue": "Geocarto International",
      "detail": "2026, 41(1): 2622174",
      "doi": "10.1080/10106049.2026.2622174",
      "code": ""
    },
    {
      "year": 2026,
      "role": "co",
      "lang": "en",
      "authors": "Liu Z., Zhang X., Fan H., <b>Li J.</b>",
      "title": "Improved InSAR-BM3D Filtering Algorithm Based on Noise Variance Estimation",
      "venue": "IEEE Geoscience and Remote Sensing Letters",
      "detail": "2026, 23: 4003305",
      "doi": "10.1109/LGRS.2025.3646071",
      "code": ""
    },
    {
      "year": 2026,
      "role": "co",
      "lang": "en",
      "authors": "Zhang X., Fan H., Huang H., <b>Li J.</b>, Xie G.",
      "title": "Integrating SBAS and a Farneback Iterative Optical Flow Model for Large-Gradient Deformation Estimation in Mining Areas",
      "venue": "IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing",
      "detail": "2026, 19: 23089–23099",
      "doi": "10.1109/JSTARS.2026.3708976",
      "code": ""
    },
    {
      "year": 2026,
      "role": "co",
      "lang": "en",
      "authors": "Huang H., Zhang X., Fan H., Li T., <b>Li J.</b>, Zhang Q.",
      "title": "Derivation of 3-D Surface Displacements in Mining Areas Using Farneback Optical Flow Method With LuTan-1 Ascending and Descending SAR Imagery",
      "venue": "IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing",
      "detail": "2026, 19: 16168",
      "doi": "10.1109/JSTARS.2026.3686757",
      "code": ""
    },
    {
      "year": 2026,
      "role": "corr",
      "lang": "zh",
      "authors": "田力, 邢雨宸, 张树森, <b>李坚*</b>.",
      "title": "基于 Prewitt 算子改进 DS-InSAR 的地表形变监测方法",
      "venue": "地理空间信息",
      "detail": "2026(11): 45–50",
      "doi": "",
      "code": ""
    },
    {
      "year": 2026,
      "role": "co",
      "lang": "zh",
      "authors": "滕仰俊, 范洪冬, <b>李坚</b>, 田泽明, 曹飞.",
      "title": "基于稠密光流的多时相热红外卫星遥感煤田火区动态监测与时空演化分析",
      "venue": "煤炭学报",
      "detail": "2026, 网络首发",
      "doi": "10.13225/j.cnki.jccs.2025.1599",
      "code": ""
    }
  ],
  "repos": [
    {
      "name": "OMC-STFT",
      "paper": "IEEE TGRS · 2026",
      "desc": "复域自适应 STFT 相位滤波。多带宽候选池、带宽相关重叠相加重构，以及逐像素相干能量择优。",
      "url": "https://github.com/lijian17372226953-maker/OMC-STFT"
    },
    {
      "name": "MEFMA",
      "paper": "IEEE JSTARS · 2026",
      "desc": "多尺度经验条纹流形自适应滤波框架。V 循环分解重构、空频自适应算子与复梯度常相位平滑。",
      "url": "https://github.com/lijian17372226953-maker/MEFMA"
    },
    {
      "name": "QEC-CVIF",
      "paper": "测绘学报 · 2026",
      "desc": "圆方差迭代干涉相位滤波。方向统计权重驱动非线性演化，并以瞬时频率补偿修复相位阶跃。",
      "url": "https://github.com/lijian17372226953-maker/QEC-CVIF-"
    }
  ],
  "journalMetrics": {
    "测绘科学": {
      "cas": "中文核心 / CSCD",
      "impact": "复合 IF 2.145",
      "source": "2025"
    },
    "Remote Sensing Letters": {
      "cas": "中科院 4区",
      "impact": "IF 1.5",
      "source": "JCR 2025"
    },
    "IEEE Geoscience and Remote Sensing Letters": {
      "cas": "中科院 3区",
      "impact": "IF 4.8",
      "source": "JCR 2025"
    },
    "IEEE Transactions on Geoscience and Remote Sensing": {
      "cas": "中科院 1区 Top",
      "impact": "IF 9.4",
      "source": "JCR 2025"
    },
    "IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing": {
      "cas": "中科院 2区",
      "impact": "IF 5.3",
      "source": "JCR 2025"
    },
    "测绘学报": {
      "cas": "中文核心 / CSCD / EI",
      "impact": "核心 IF 2.953",
      "source": "CJCR 2025"
    },
    "武汉大学学报（信息科学版）": {
      "cas": "中文核心 / CSCD / EI",
      "impact": "中信所 IF 3.262",
      "source": "CJCR 2025"
    },
    "遥感学报": {
      "cas": "中文核心 / CSCD / EI",
      "impact": "",
      "source": ""
    },
    "International Journal of Applied Earth Observation and Geoinformation": {
      "cas": "中科院 1区 Top",
      "impact": "IF 8.6",
      "source": "JCR 2025"
    },
    "Geocarto International": {
      "cas": "中科院 4区",
      "impact": "IF 3.9",
      "source": "JCR 2025"
    },
    "地理空间信息": {
      "cas": "中国科技核心",
      "impact": "复合 IF 1.233",
      "source": "2025"
    },
    "煤炭学报": {
      "cas": "中文核心 / CSCD / EI",
      "impact": "",
      "source": ""
    }
  }
};

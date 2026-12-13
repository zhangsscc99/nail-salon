# 素材与风格参考（只作参考，不随包分发）

## 一、甲面款式类型库（首版全部程序化矢量绘制）

按复杂度从低到高，对应关卡难度曲线：

1. 纯色 / 单色 —— 全手同色
2. 跳色 —— 5 指 2–3 种颜色错开
3. 法式 —— 甲尖弧线 + 底色，弧线宽度/位置可判准确度
4. 渐变 / 猫眼 —— 双色过渡、方向性高光
5. 带钻 —— 甲面点缀 1–3 颗水钻（尺寸/位置不同）
6. 蝴蝶结 / 立体系饰 —— 3D 贴饰，需 UV 灯固形才算完成
7. 混搭 —— 同一单里 5 指各不同（终盘关卡）

## 二、参考图（仅风格对照，来源均为公开页面，不打包进产物）

- 蝴蝶结款：https://thefernedit.com/nail-ideas/coquette-bow-nail-designs
- 水钻款：https://1996nailstudio.com/en/blog/rhinestone-nail-designs
- 3D 贴饰：https://cutiecure.app/blog/3d-nail-art
- 法式 + 立体：https://thefrenchtipnails.com/3d-nails-design-ideas
- 手部特写实拍（Pexels）：https://www.pexels.com/photo/close-up-of-hand-with-elegant-red-nail-art-34871565/
- 手部特写实拍（CC0）：https://www.rawpixel.com/image/5926347/photo-image-public-domain-hand-pink

取用原则：只学款式结构、比例、配色关系；产物内不得引用任何外链图片，打包必须离线可用。

## 三、同类产品界面参考

- 美甲精灵（抖音小游戏）：https://m.youxibao.com/game/163885.html
- 魔法美甲沙龙：https://17yoo.cn/detail/11990

## 四、平台文档

- 小游戏配置：https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/framework/mini-game-configuration
- 获客版接入指南：https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/feed/customer-access-guide

## 五、美术升级路线（第二版再做）

首版程序化矢量；若用户体验需要更真的手模，改用本机 mflux 生成本地手模特写图（离线入包），或由用户直接提供生成图，放入 `detail/assets/art/` 后由画布叠加甲面。

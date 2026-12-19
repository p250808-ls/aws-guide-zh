# ☁️ AWS 白話自學指南（繁體中文）

**網站：https://p250808-ls.github.io/aws-guide-zh/**

把英文社群指南 [The Open Guide to AWS](https://github.com/open-guides/og-aws) 改寫成繁體中文的自學網站，供個人學習使用。

每章包含：白話說明與生活比喻、什麼時候用、核心名詞表、實用技巧、常見陷阱、**這幾年的變化**（原文最後更新約 2022 年）、3 題小測驗、延伸閱讀。

網站功能：七站學習路線、全站搜尋（按 `/`）、學習進度（存在瀏覽器裡）、名詞表、深色模式、手機版。

## 資料夾說明

| 位置 | 內容 |
|---|---|
| `README.md` | 英文原文（來源，未修改） |
| `site/content/*.md` | 中文章節（每個服務一章） |
| `site/chapters.mjs` | 章節順序與分組 |
| `site/build.mjs`、`site/assets/` | 產生網站的程式與樣式 |
| `site/WRITING_GUIDE.md` | 中文章節的寫作規範 |
| `docs/` | 產生出來的網站（GitHub Pages 直接發布這個資料夾） |

## 重新產生網站

```powershell
cd site
npm install
node build.mjs
```

## 授權

原文 README 標示採用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)（倉庫內 LICENSE.txt 為 CC BY 4.0，本站取較嚴格的 BY-SA），作者見 [AUTHORS.md](../AUTHORS.md)。本中文版為改寫與翻譯，同樣以 CC BY-SA 4.0 釋出。內容可能已過時，請以 [AWS 官方文件](https://docs.aws.amazon.com/) 為準。

# auto_web_game — Tiny Craft Shop / ちいさな雑貨屋

Claude が毎週自動で開発するブラウザゲーム（放置系のお店経営）。

- 遊ぶ：GitHub Pages のテスト用ページ（main への push で自動更新）
- 設計：`DESIGN.md`
- 方針の指示：`DIRECTION.md` を編集
- やることリスト：`BACKLOG.md`、開発の記録：`DEVLOG.md`
- 宣伝用のメイン画像：`promo/main.png`（サムネイル作成用）

## 手元で動かす
```
npx serve game        # または任意の静的サーバーで game/ を配信
npm test              # ロジックのテスト
npm run sim           # 自動で遊ぶボットで、進み具合とバランスを確認
npm run browser       # ブラウザでの動作確認とスクリーンショット（Playwright が必要）
```

## CrazyGames に提出するとき
`game/` フォルダの中身を zip にしてアップロードする（`index.html` が入口）。

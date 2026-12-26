# 振って！チャーハン ランキングサーバー

Cloudflare Workers と D1 で動きます。

## 公開

Cloudflare の Worker `wok-ranking` がこのリポジトリにつながっています。`main` に push すると、データベースの変更（`migrations/`）を適用してから公開されます。

Cloudflare 側のビルド設定は、フォルダーが `/ranking-server`、公開コマンドが `npm run deploy` です。

公開された `https://….workers.dev` を、`chahan/index.html` の `RANKING_API` に入れます。空のあいだ、ゲームにランキングは表示されません。

管理画面を使うには、Cloudflare の Worker の Settings にある Variables and Secrets で、`ADMIN_KEY`（12文字以上のパスワード）を Secret として追加します。

## 記録の削除

`https://….workers.dev/admin` を開き、`ADMIN_KEY` のパスワードを入れます。

## しくみ

- `POST /start` 開始時刻に署名した番号を返します。
- `POST /register` 番号、経過時間、粒の数の合計、あおり回数、名前を確かめて登録します。1回のプレイは1度だけ登録できます。
- `GET /ranking?period=today|all` 上位100人と自分の順位を返します。1人1記録(良いほう)、日付は日本時間です。
- `POST /picture` 番号と経過時間を確かめて、画像保存ページ（`chahan/save/`）のURLに入れる結果に署名します。`GET /picture` は、その署名が正しいかを返します。どちらも何も保存しません。
- 順位は、ちょうど良い%、あおり回数の順に高いほうが上です。同じなら同順位です。

ゲームの1回の長さを変えたら、`wrangler.jsonc` の `MIN_PLAY_SECONDS` も合わせてください。

## 手元で動かす

`npm install` のあと `npm run dev`。テストは `npm test`。

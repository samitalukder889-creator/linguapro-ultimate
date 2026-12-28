# LinguaPro Ultimate — Cloudflare Workers project

এই ZIP-এ একটি সম্পূর্ণ Cloudflare Worker প্রজেক্ট আছে। এটি static ZIP upload হিসেবে নয়, Wrangler দিয়ে deploy করার জন্য সাজানো হয়েছে।

## ZIP-এর ফাইল
- `src/index.js` — সম্পূর্ণ website + translation API
- `wrangler.toml` — Worker configuration এবং Workers AI binding
- `package.json` — Wrangler command

## Deploy করার নিয়ম

### কম্পিউটার থেকে
1. ZIP extract করুন।
2. প্রজেক্ট ফোল্ডারে Terminal/Command Prompt খুলুন।
3. চালান: `npm install`
4. Cloudflare-এ login করুন: `npx wrangler login`
5. Deploy করুন: `npx wrangler deploy`

`wrangler.toml`-এ `[ai] binding = "AI"` আগে থেকেই আছে। Deploy-এর পর Cloudflare account-এ Workers AI access/availability সক্রিয় থাকতে হবে।

### গুরুত্বপূর্ণ
- Cloudflare Dashboard-এর “Upload ZIP” বা static asset uploader-এ এই ZIP আপলোড করবেন না। `wrangler.toml` থাকা Worker project deploy করতে Wrangler ব্যবহার করতে হবে।
- শুধু Android ফোন ব্যবহার করলে GitHub repository-তে এই ফাইলগুলো রাখুন এবং Cloudflare Workers-এর Git integration/build settings থেকে deploy করুন, অথবা কম্পিউটার/Termux-এ Wrangler চালান।
- অনুবাদ সীমাহীন নয়। Workers AI-এর account quota, model availability ও Cloudflare-এর মূল্য/নীতির অধীন।
- এই প্রজেক্টে API token কোডের মধ্যে রাখা হয়নি।
- Production ব্যবহারের আগে Cloudflare rate limiting এবং abuse protection চালু করুন।

## Health check
Deploy করার পর `https://YOUR-WORKER.workers.dev/api/health` খুলুন। `aiConfigured: true` দেখা গেলে binding যুক্ত আছে।

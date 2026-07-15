const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

// توکن ربات
const TOKEN = '8815573533:AAH-D5Y23MiHVIOl_IGy4RBqzCtw5i7DB4k';

// تابع دریافت نرخ ارز
async function getExchangeRate(from, to) {
    try {
        const url = `https://api.exchangerate-api.com/v4/latest/${from}`;
        const response = await axios.get(url);
        return response.data.rates[to];
    } catch (error) {
        console.error('خطا در دریافت نرخ:', error.message);
        return null;
    }
}

// هندلر اصلی ربات
app.post(`/webhook/${TOKEN}`, async (req, res) => {
    const message = req.body.message;
    if (!message) {
        return res.sendStatus(200);
    }

    const chatId = message.chat.id;
    const text = message.text;

    // پاسخ به /start
    if (text === '/start') {
        await axios.post(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
            chat_id: chatId,
            text: `🤖 سلام! به ربات نرخ ارز خوش آمدید.\n\n` +
                  `برای دریافت نرخ ارز از دستور زیر استفاده کنید:\n` +
                  `/rate USD/EUR\n` +
                  `/rate USD/IRR\n` +
                  `/rate EUR/USD\n\n` +
                  `مثال: /rate USD/EUR`
        });
        return res.sendStatus(200);
    }

    // پاسخ به /rate
    if (text && text.startsWith('/rate')) {
        const parts = text.split(' ');
        if (parts.length < 2) {
            await axios.post(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
                chat_id: chatId,
                text: '⚠️ لطفاً به این صورت وارد کنید:\n/rate USD/EUR'
            });
            return res.sendStatus(200);
        }

        const currencyPair = parts[1].toUpperCase();
        const [fromCurrency, toCurrency] = currencyPair.split('/');

        if (!fromCurrency || !toCurrency) {
            await axios.post(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
                chat_id: chatId,
                text: '⚠️ فرمت نامعتبر! از فرمت /rate USD/EUR استفاده کنید.'
            });
            return res.sendStatus(200);
        }

        // دریافت نرخ
        const rate = await getExchangeRate(fromCurrency, toCurrency);

        if (rate === null) {
            await axios.post(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
                chat_id: chatId,
                text: `❌ نتوانستم نرخ را دریافت کنم.\nواحدهای پولی معتبر: USD, EUR, IRR, GBP, CAD`
            });
            return res.sendStatus(200);
        }

        await axios.post(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
            chat_id: chatId,
            text: `💰 نرخ لحظه‌ای:\n\n📌 ${fromCurrency} → ${toCurrency}\n🔢 ${rate}\n\n🕐 ${new Date().toLocaleString('fa-IR')}`
        });
        return res.sendStatus(200);
    }

    // پاسخ به سایر پیام‌ها
    await axios.post(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
        chat_id: chatId,
        text: '❓ دستور نامعتبر!\nاز /start یا /rate USD/EUR استفاده کنید.'
    });
    res.sendStatus(200);
});

// تنظیم Webhook
async function setWebhook() {
    const url = `https://api.telegram.org/bot${TOKEN}/setWebhook`;
    const webhookUrl = `https://YOUR_RENDER_URL.onrender.com/webhook/${TOKEN}`;
    
    try {
        const response = await axios.post(url, {
            url: webhookUrl
        });
        console.log('✅ Webhook تنظیم شد:', response.data);
    } catch (error) {
        console.error('❌ خطا در تنظیم Webhook:', error.message);
    }
}

// راه‌اندازی سرور
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`✅ ربات روی پورت ${PORT} در حال اجراست...`);
    setWebhook();
});
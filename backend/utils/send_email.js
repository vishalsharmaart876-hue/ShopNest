const nodemailer = require("nodemailer");

const sendWithResend = async (to, subject, text) => {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;

    if (!apiKey || !from) {
        console.error("Resend requires RESEND_API_KEY and RESEND_FROM_EMAIL.");
        return false;
    }

    try {
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ from, to: [to], subject, text }),
            signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) {
            console.error(`Resend email request failed with HTTP ${response.status}.`);
            return false;
        }

        return true;
    } catch (error) {
        console.error("Resend email request failed:", error.message);
        return false;
    }
};

const sendWithBrevo = async (to, subject, text) => {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.BREVO_FROM_EMAIL;

    if (!apiKey || !senderEmail) {
        console.error("Brevo requires BREVO_API_KEY and BREVO_FROM_EMAIL.");
        return false;
    }

    try {
        const response = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                "api-key": apiKey,
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify({
                sender: {
                    name: process.env.BREVO_FROM_NAME || "ShopNest",
                    email: senderEmail,
                },
                to: [{ email: to }],
                subject,
                textContent: text,
            }),
            signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) {
            let reason = "";
            try {
                const errorBody = await response.json();
                reason = errorBody.message || errorBody.code || "";
            } catch {
                // Keep the HTTP status when Brevo returns a non-JSON response.
            }
            console.error(
                `Brevo email request failed with HTTP ${response.status}${reason ? `: ${reason}` : ""}.`,
            );
            return false;
        }

        return true;
    } catch (error) {
        console.error("Brevo email request failed:", error.message);
        return false;
    }
};

const sendWithSmtp = async (to, subject, text) => {
    try {
        const transporter = nodemailer.createTransport({
            service: "Gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000,
        });

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to,
            subject,
            text,
        });

        return true;
    } catch (error) {
        console.error("SMTP email request failed:", error.message);
        return false;
    }
};

const sendEmail = (to, subject, text) => {
    const provider = (process.env.EMAIL_PROVIDER || "smtp").toLowerCase();
    if (provider === "brevo") return sendWithBrevo(to, subject, text);
    if (provider === "resend") return sendWithResend(to, subject, text);
    if (provider === "smtp") return sendWithSmtp(to, subject, text);

    console.error(`Unsupported EMAIL_PROVIDER: ${provider}`);
    return false;
};

module.exports = sendEmail;

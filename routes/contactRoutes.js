
const express = require("express");
const { appendFile, mkdir } = require("node:fs/promises");
const path = require("node:path");

const router = express.Router();
const inbox = path.join(__dirname, "../data/contact-messages.jsonl");

router.post("/", async (req, res) => {
    const fields = ["name", "email", "message"];
    console.log("CONTACT ROUTE VERSION 2 - EMAIL TEST");
    
    if (!fields.every(field => typeof req.body?.[field] === "string")) {
        return res.status(400).json({
            message: "Complete all three fields."
        });
    }

    const [name, email, message] = fields.map(field =>
        req.body[field].trim()
    );

    if (
        !name ||
        name.length > 100 ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !message ||
        message.length > 3000
    ) {
        return res.status(400).json({
            message: "Enter a valid name, email, and message."
        });
    }

    const subject = req.body.subject;

    if (
        subject !== undefined &&
        (typeof subject !== "string" ||
        !subject.trim() ||
        subject.trim().length > 100)
    ) {
        return res.status(400).json({
            message: "Enter a valid subject."
        });
    }

    try {
        const entry = {
            name,
            email,
            subject: subject?.trim(),
            message,
            receivedAt: new Date().toISOString()
        };

      // Save message locally
await mkdir(path.dirname(inbox), { recursive: true });

await appendFile(
    inbox,
    JSON.stringify(entry) + "\n",
    { mode: 0o600 }
);

        // Check Web3Forms key
        const accessKey = process.env.WEB3FORMS_ACCESS_KEY;

        if (!accessKey) {
            console.error("Web3Forms access key is missing.");

            return res.status(500).json({
                message: "Message saved, but email service is not configured."
            });
        }

        // Send message through Web3Forms
        const response = await fetch(
            "https://api.web3forms.com/submit",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    access_key: accessKey,
                    name: name,
                    email: email,
                    subject: subject?.trim() || "New Recipe Explorer Contact Message",
                    message: message,
                    from_name: "Recipe Explorer",
                    replyto: email
                })
            }
        );

        const responseText = await response.text();

       console.log("Web3Forms status:", response.status);
       console.log("Web3Forms response:", responseText);

      let result;

try {
    result = JSON.parse(responseText);
} catch (error) {
    console.error("Invalid Web3Forms response:", responseText);

    return res.status(502).json({
        message: "Email service returned an invalid response."
    });
}

        if (!response.ok || !result.success) {
            console.error("Web3Forms error:", result);

            return res.status(502).json({
                message: "Message saved, but email delivery failed."
            });
        }

        return res.status(201).json({
            success: true,
            message: "Your message was sent successfully!"
        });

    } catch (error) {
        console.error("Contact error:", error.message);

        return res.status(500).json({
            message: "Unable to process your message. Please try again."
        });
    }
});

module.exports = router;


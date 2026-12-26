
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("contactForm");
    const status = document.getElementById("contactStatus");
    const submit = form.querySelector('[type="submit"]');

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        submit.disabled = true;
        status.dataset.state = "";
        status.textContent = "Sending your message…";

        try {
            const fields = Object.fromEntries(
                new FormData(form).entries()
            );

            const response = await fetch(
                "https://api.web3forms.com/submit",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify(fields)
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to send your message."
                );
            }

            form.reset();
            status.dataset.state = "success";
            status.textContent =
                "Thank you! Your message was sent successfully.";

        } catch (error) {
            console.error("Contact form error:", error);

            status.dataset.state = "error";
            status.textContent =
                error.message || "Unable to send your message. Please try again.";

        } finally {
            submit.disabled = false;
        }
    });
});


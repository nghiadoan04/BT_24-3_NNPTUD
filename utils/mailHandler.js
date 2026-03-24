const nodemailer = require("nodemailer");


const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,
    secure: false,
    auth: {
        user: "59da9914bb67fc",
        pass: "9343788f4d937e",
    },
});

module.exports = {
    sendMail: async (to,url) => {
        const info = await transporter.sendMail({
            from: 'Admin@hahah.com',
            to: to,
            subject: "request resetpassword email",
            text: "click vao day de reset",
            html: "click vao <a href="+url+">day</a> de reset",
        });

        console.log("Message sent:", info.messageId);
    },
    
    sendPasswordEmail: async (to, username, password) => {
        const info = await transporter.sendMail({
            from: 'Admin@hahah.com',
            to: to,
            subject: "Tài khoản đã được tạo - Mật khẩu đăng nhập",
            text: `Xin chào ${username},\n\nTài khoản của bạn đã được tạo thành công.\n\nThông tin đăng nhập:\nUsername: ${username}\nPassword: ${password}\n\nVui lòng đổi mật khẩu sau lần đăng nhập đầu tiên.`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">Xin chào ${username},</h2>
                    <p>Tài khoản của bạn đã được tạo thành công.</p>
                    <div style="background-color: #f5f5f5; padding: 20px; border-radius: 5px; margin: 20px 0;">
                        <h3 style="color: #555;">Thông tin đăng nhập:</h3>
                        <p><strong>Username:</strong> ${username}</p>
                        <p><strong>Password:</strong> <span style="background-color: #fff; padding: 5px 10px; border: 1px solid #ddd; border-radius: 3px; font-family: monospace;">${password}</span></p>
                    </div>
                    <p style="color: #666; font-size: 14px;">
                        <strong>Lưu ý:</strong> Vui lòng đổi mật khẩu sau lần đăng nhập đầu tiên.
                    </p>
                    <p style="color: #999; font-size: 12px; margin-top: 30px;">
                        Email này được gửi tự động, vui lòng không trả lời.
                    </p>
                </div>
            `
        });

        console.log("Password email sent to:", to, "Message ID:", info.messageId);
        return info;
    }
}
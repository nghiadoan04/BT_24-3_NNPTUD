let userModel = require("../schemas/users");
let bcrypt = require('bcrypt');
let ExcelJS = require('exceljs');
let fs = require('fs');
let path = require('path');
let { generateRandomPassword } = require('../utils/passwordGenerator');
let { sendPasswordEmail } = require('../utils/mailHandler');
let roleModel = require('../schemas/roles');

module.exports = {
    CreateAnUser: async function (username, password, email, role,session,
        fullName, avatarUrl, status, loginCount
    ) {
        let newUser = new userModel({
            username: username,
            password: password,
            email: email,
            fullName: fullName,
            avatarUrl: avatarUrl,
            status: status,
            role: role,
            loginCount: loginCount
        })
        await newUser.save({session});
        return newUser;
    },
    FindUserByUsername: async function (username) {
        return await userModel.findOne({
            isDeleted: false,
            username: username
        })
    }, FindUserByEmail: async function (email) {
        return await userModel.findOne({
            isDeleted: false,
            email: email
        })
    },
    FindUserByToken: async function (token) {
        let result =  await userModel.findOne({
            isDeleted: false,
            forgotPasswordToken: token
        })
        if(result.forgotPasswordTokenExp>Date.now()){
            return result;
        }
        return false
    },
    CompareLogin: async function (user, password) {
        if (bcrypt.compareSync(password, user.password)) {
            user.loginCount = 0;
            await user.save()
            return user;
        }
        user.loginCount++;
        if (user.loginCount == 3) {
            user.lockTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
            user.loginCount = 0;
        }
        await user.save()
        return false;
    },
    GetUserById: async function (id) {
        try {
            let user = await userModel.findOne({
                _id: id,
                isDeleted: false
            }).populate('role')
            return user;
        } catch (error) {
            return false;
        }
    },

    ImportUsersFromExcel: async function (filePath) {
        try {
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.readFile(filePath);
            const worksheet = workbook.getWorksheet(1);

            // Get user role ID
            const userRole = await roleModel.findOne({ name: 'user', isDeleted: false });
            if (!userRole) {
                throw new Error("Role 'user' not found in database");
            }

            const results = {
                success: [],
                errors: []
            };

            // Process rows with async/await
            const rowsToProcess = [];
            worksheet.eachRow((row, rowNum) => {
                if (rowNum > 1) {
                    rowsToProcess.push({ row, rowNum });
                }
            });

            for (const { row, rowNum } of rowsToProcess) {
                try {
                    const username = row.getCell(1).value;
                    const emailCell = row.getCell(2).value;
                    
                    // Handle formula result or text value
                    let email = emailCell;
                    if (typeof emailCell === 'object' && emailCell !== null) {
                        email = emailCell.result || emailCell.text || emailCell.toString();
                    }

                    // Validate username and email
                    if (!username || !email) {
                        results.errors.push({
                            row: rowNum,
                            message: 'Username hoặc email không hợp lệ'
                        });
                        continue;
                    }

                    // Check if user already exists
                    const existingUser = await userModel.findOne({
                        $or: [{ username: username }, { email: email }]
                    });

                    if (existingUser) {
                        results.errors.push({
                            row: rowNum,
                            username: username,
                            message: 'Username hoặc email đã tồn tại'
                        });
                        continue;
                    }

                    // Generate random password (16 characters)
                    const password = generateRandomPassword(16);

                    // Hash password
                    const hashedPassword = bcrypt.hashSync(password, 10);

                    // Create new user
                    const newUser = new userModel({
                        username: username,
                        email: email,
                        password: hashedPassword,
                        role: userRole._id,
                        status: false
                    });

                    await newUser.save();

                    // Send password email
                    try {
                        await sendPasswordEmail(email, username, password);
                    } catch (emailError) {
                        console.log("Warning: Email not sent to", email, "but user was created");
                    }

                    results.success.push({
                        row: rowNum,
                        username: username,
                        email: email,
                        message: 'Tài khoản được tạo thành công. Email mật khẩu đã được gửi.'
                    });

                } catch (error) {
                    results.errors.push({
                        row: rowNum,
                        message: error.message
                    });
                }
            }

            // Close and delete the uploaded file
            workbook.destroy();
            fs.unlinkSync(filePath);

            return results;

        } catch (error) {
            // Delete file if it exists
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
            throw error;
        }
    }
}
const WebSocket = require('ws');
const crypto = require('crypto');
const config = require('../utils/sparkConfig');

class SparkService {
    constructor() {
        this.answer = "";
    }

    // 生成鉴权URL
    createUrl(appid, apiKey, apiSecret, sparkUrl) {
        const url = new URL(sparkUrl);
        const host = url.host;
        const path = url.pathname;
        
        // 生成RFC1123格式的时间戳
        const date = new Date().toUTCString();
        
        // 拼接字符串
        const signatureOrigin = `host: ${host}\ndate: ${date}\nGET ${path} HTTP/1.1`;
        
        // 进行hmac-sha256进行加密
        const signatureSha = crypto.createHmac('sha256', apiSecret)
            .update(signatureOrigin)
            .digest('base64');
        
        const authorizationOrigin = `api_key="${apiKey}", algorithm="hmac-sha256", headers="host date request-line", signature="${signatureSha}"`;
        const authorization = Buffer.from(authorizationOrigin).toString('base64');
        
        // 拼接鉴权参数
        const params = {
            authorization,
            date,
            host
        };
        
        return `${sparkUrl}?${new URLSearchParams(params).toString()}`;
    }

    // 生成请求参数
    genParams(appid, domain, question, requestType = "chat") {
        const data = {
            header: {
                app_id: appid,
                uid: "12345"
            },
            parameter: {
                chat: {
                    domain: domain,
                    temperature: 0.5,
                    max_tokens: 1024
                }
            },
            payload: {
                message: {
                    text: requestType === "chat" ? [
                        {
                            role: "user",
                            content: question
                        }
                    ] : question
                }
            }
        };

        if (requestType === "picture") {
            data.parameter.chat.top_k = 4;
        }

        return data;
    }

    // 处理WebSocket消息
    handleMessage(message) {
        const data = JSON.parse(message);
        const code = data.header.code;
        
        if (code !== 0) {
            throw new Error(`请求错误: ${code}, ${JSON.stringify(data)}`);
        }

        const choices = data.payload.choices;
        const status = choices.status;
        
        if (choices.text[0].content) {
            this.answer += choices.text[0].content;
        }

        return status === 2;
    }

    // 发送聊天请求
    async chat(question) {
        const { appid, api_key, api_secret, domain, spark_url } = config.chat;
        return new Promise((resolve, reject) => {
            this.answer = "";
            const wsUrl = this.createUrl(appid, api_key, api_secret, spark_url);
            const ws = new WebSocket(wsUrl, {
                rejectUnauthorized: false
            });

            ws.on('open', () => {
                const data = this.genParams(appid, domain, question, "chat");
                ws.send(JSON.stringify(data));
            });

            ws.on('message', (message) => {
                try {
                    const isComplete = this.handleMessage(message);
                    if (isComplete) {
                        ws.close();
                        resolve(this.answer);
                    }
                } catch (error) {
                    ws.close();
                    reject(error);
                }
            });

            ws.on('error', (error) => {
                reject(error);
            });
        });
    }

    // 发送图像识别请求
    async imageRecognition(imageBase64, question) {
        const { appid, api_key, api_secret, domain, spark_url } = config.image;
        return new Promise((resolve, reject) => {
            this.answer = "";
            const wsUrl = this.createUrl(appid, api_key, api_secret, spark_url);
            const ws = new WebSocket(wsUrl, {
                rejectUnauthorized: false
            });

            const imageQuestion = [
                {
                    role: 'user',
                    content: imageBase64,
                    content_type: 'image'
                },
                {
                    role: 'user',
                    content: question,
                    content_type: 'text'
                }
            ];

            ws.on('open', () => {
                const data = this.genParams(appid, domain, imageQuestion, "picture");
                ws.send(JSON.stringify(data));
            });

            ws.on('message', (message) => {
                try {
                    const isComplete = this.handleMessage(message);
                    if (isComplete) {
                        ws.close();
                        resolve(this.answer);
                    }
                } catch (error) {
                    ws.close();
                    reject(error);
                }
            });

            ws.on('error', (error) => {
                reject(error);
            });
        });
    }
}

module.exports = new SparkService(); 
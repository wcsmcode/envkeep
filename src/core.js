const fs = require('fs');
const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';
const KEY_SALT = 'ENVKEEP_SECRET_KEY_2026'; // Đổi bừa một chuỗi để tạo dấu ấn của riêng mày
const HASH_TAG = '$ENVKHASH:'; // Cái đuôi nhận diện dấu vân tay

// CONFIG
const RESET = "\x1b[0m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const RED = "\x1b[31m";
const BLUE = "\x1b[36m";

// Hàm phụ để tính nhanh mã hash SHA-256 của file .env thô
function getHash(content) {
    return crypto.createHash('sha256').update(content).digest('hex');
}

// Ép mật khẩu người dùng thành khóa chuẩn 32-byte
function deriveKey(password) {
    return crypto.scryptSync(password, KEY_SALT, 32);
}

// Hàm mã hóa
function lockEnv(password) {
    if (!fs.existsSync('.env')) {
        console.error(`${RED}[ERROR]${RESET}: .env not found! Ensure there is a .env file or you are in the correct directory.`);
        return;
    }
    const rawText = fs.readFileSync('.env', 'utf8');
    const currentHash = getHash(rawText); // 1. Tính hash của file .env hiện tại

    const key = deriveKey(password);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(rawText, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    // 2. Cấu trúc file mới: IV:Data$ENVKHASH:Hash
    const finalPayload = `${iv.toString('hex')}:${encrypted}${HASH_TAG}${currentHash}`;
    fs.writeFileSync('.env.envk', finalPayload);
    console.log(`${GREEN}[SUCCESS]${RESET}: .env encrypted to .env.envk`);
}

// Hàm giải mã
function unlockEnv(password) {
    if (!fs.existsSync('.env.envk')) {
        console.error(`${RED}[ERROR]${RESET}: .env.envk not found! Ensure there is a .env.envk file or you are in the correct directory.`);
        return;
    }
    const fullPayload = fs.readFileSync('.env.envk', 'utf8');
    
    // 1. Tách phần Hash ở đuôi ra trước
    const [cryptoPart, savedHash] = fullPayload.split(HASH_TAG);
    // 2. Tách tiếp IV và Data đã mã hóa từ phần cryptoPart ban đầu
    const [ivHex, encryptedText] = cryptoPart.split(':');
    
    try {
        const key = deriveKey(password);
        const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
        let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        
        // 3. Ghi file .env sạch sẽ (đã gọt bỏ phần đuôi hash hoàn toàn)
        fs.writeFileSync('.env', decrypted);
        console.log(`${GREEN}[SUCCESS]${RESET}: .env.envk decrypted to .env`);
    } catch (e) {
        console.error(`${RED}[FAILED]${RESET}: Wrong key, or file corrupted. `);
    }
}

// Hàm kiểm tra trạng thái nâng cấp vừa kiểm tra tồn tại vừa kiểm tra thay đổi nội dung
function checkStatus() {
    const envExists = fs.existsSync('.env');
    const envkExists = fs.existsSync('.env.envk');

    // Trường hợp 1: Có file .env.envk (đang kích hoạt bảo mật)
    if (envkExists) {
        console.log('Status: .env.envk detected, .env is encrypted');
        
        // Nếu có cả file .env thô ở đó, ta bốc đuôi hash ra đối chiếu xem có ai sửa trộm không
        if (envExists) {
            const currentRawContent = fs.readFileSync('.env', 'utf8');
            const currentHash = getHash(currentRawContent);

            const fullPayload = fs.readFileSync('.env.envk', 'utf8');
            const [_, savedHash] = fullPayload.split(HASH_TAG);

            if (savedHash && currentHash === savedHash) {
                console.log(`${GREEN}[STATUS: OK]${RESET}: File .env is up to date with the encrypted version.`);
            } else {
                console.log(`${YELLOW}[STATUS: WARNING]${RESET}: File .env has been modified since last encryption! Possible tampering detected. type "envk encrypt" to update the hash`);
            }
        }
    } 
    // Trường hợp 2: Chỉ có file .env thô, chưa từng encrypt
    else if (envExists && !envkExists) {
        console.log(`${BLUE}[STATUS: INFO]${RESET}: .env detected, no encryption. Type "envk encrypt" to secure it!`);
    } 
    // Trường hợp 3: Đéo có file nào cả
    else {
        console.log(`${BLUE}[STATUS: INFO]${RESET}: No .env or .env.envk file found.`);
    }
}

// Xuất bản các hàm ra ngoài
module.exports = { lockEnv, unlockEnv, checkStatus };
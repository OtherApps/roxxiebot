
// start of  discord npm stuff 
// install node-fetch@1.7.3  othimwise will get a fetch error
/*


*/

const http = require("http");
require('dotenv').config();
var express =  require('express'); 
var app = express(); 
const bodyParser= require('body-parser');
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 }); // Cache for 10 minutes
//import { getWeatherDescription } from './weatherCodes.js';
const { getWeatherDescription } = require('./weatherCodes.js');
var jsonsave
var found=false;
const path2 = require('path');
const date = new Date();
const yad=date.getDate();
const fs1 = require("fs")
const fs = require("fs").promises;
const fs3 = require("fs").promises;
const path3 = require("path");
const fileQueues = new Map();
var RunningCurrently =[];

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'james1234',
  database: 'test',
  waitForConnections: true,
  connectionLimit: 10
});

class FileCoordinator {
  constructor() {
    this.activeWrites = Promise.resolve();
    this.activeReads = 0;
    this.writeQueue = [];
  }

  // Safe read: Waits for active writes to finish, then blocks new writes until done
  async safeRead(filePath) {
    // Wait for any ongoing write operations to clear out
    await this.activeWrites;

    this.activeReads++;

    try {
      const data = await fs.readFile(filePath, 'utf-8');
      return data;
    } finally {
      this.activeReads--;
    }
  }

  // Safe write: Queues up and executes sequentially, waiting for all reads to finish
  async safeWrite(filePath, data) {
    // Append this write operation to the end of the promise chain
    this.activeWrites = this.activeWrites.then(async () => {

      // Wait for any active reads to finish before writing
      while (this.activeReads > 0) {
        await new Promise(resolve => setTimeout(resolve, 5));
      }

      console.log(`[Queue] Writing to ${filePath}...`);

      await fs.writeFile(filePath, data, {flag:'a'});

    }).catch(err => {
      console.error(`[Queue Error]`, err);
    });

    return this.activeWrites;
  }
}


const coordinator = new FileCoordinator();

const fileCache = new Set();
const stripe = require('stripe')('');
  

console.log("Running");
const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

var checkname= months[date.getMonth()]+"_"+"RoxxieToxxic_vipboard2.json";
var hist="history_"+checkname;
/*kick listen and api */

const crypto = require("crypto");


// Backend stuff  
const CLIENT_ID = "";
const CLIENT_SECRET = "";


const CHANNEL_NAME="RoxxieToxxic"

const PORT = 8181;
const PUBLIC_BASE_URL = "https://swan-tight-porpoise.ngrok-free.app";
const OAUTH_CALLBACK = `${PUBLIC_BASE_URL}/kick/callback`; 
const WEBHOOK_URL = `${PUBLIC_BASE_URL}/kick/webhook`;

const SCOPES = [
    "user:read",
    "channel:read",
    "events:subscribe"
];

let oauthState = null;
let codeVerifier = null;

let accessToken = null;
let refreshToken = null;

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "*");
    res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
	 res.setHeader("ngrok-skip-browser-warning", "true");
    next();
});

// Keep the raw request body.
// Kick signs:
// messageId.timestamp.rawBody
app.use(express.json({
    verify: (req, res, buf) => {
        req.rawBody = buf;
    }
}));


app.get('/db/',async(req,res)=>{
	const dbName=(req.query.db||'roxxietoxxic_november_2025_points')
	Sql_GetAllUsers(dbName).then(rows => {
    res.send(rows)
});
	
	
})
app.get('/api/weather', async (req, res) => {

    const city = (req.query.city || 'Cardiff').trim();
    const countryCode = (req.query.country || 'GB').trim().toUpperCase();

    const cacheKey = `${city.toLowerCase()}_${countryCode}`;

    const cachedData = cache.get(cacheKey);

    if (cachedData) {
        return res.json({
            source: 'cache',
            data: cachedData
        });
    }

    try {

        // 1. Geocode the city
        const geoUrl =
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&countryCode=${countryCode}`;

        const geoRes = await fetch(geoUrl);
        const geoData = await geoRes.json();

        if (!geoRes.ok) {
            throw new Error('Geocoding service failed');
        }

        if (!geoData.results?.length) {
            return res.status(404).json({
                error: `City '${city}' not found`
            });
        }

        const {
            name,
            admin1,
            country,
            latitude,
            longitude
        } = geoData.results[0];

        // 2. Fetch weather data
        const weatherUrl =
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;

        const weatherRes = await fetch(weatherUrl);
        const weatherData = await weatherRes.json();

        if (!weatherRes.ok || !weatherData.current) {
            throw new Error('Weather service failed');
        }

        const code = weatherData.current.weather_code;

        // 3. Build response
        const cleanPayload = {
            location: `${name}, ${admin1 || ''}, ${country}`.replace(', ,', ','),
            temperatureC: weatherData.current.temperature_2m,
            humidityPercent: weatherData.current.relative_humidity_2m,
            windSpeedKmh: weatherData.current.wind_speed_10m,
            weatherCode: code,
            condition: getWeatherDescription(code),
            updatedAt: weatherData.current.time
        };

        // 4. Save in cache
        cache.set(cacheKey, cleanPayload);

        res.json({
            source: 'open-meteo',
            data: cleanPayload
        });

    } catch (err) {

        console.error('Weather API error:', err);

        res.status(502).json({
            error: 'Upstream weather service unavailable'
        });
    }
});



app.get("/kick/", (req, res) => {

    res.send(`
        <html>
        <body style="font-family:Arial">

            <h1>Kick Webhook Server</h1>

            <p>Channel: ${CHANNEL_NAME}</p>

            <p>
                <a href="/kick/login">
                    Connect Kick
                </a>
            </p>

        </body>
        </html>
    `);

});


app.get("/kick/login", (req, res) => {

    if (!CLIENT_ID) {

        return res.status(500).send(
            "CLIENT_ID is empty."
        );

    }

    // ---------------------------------------------
    // PKCE CODE VERIFIER
    // ---------------------------------------------

    codeVerifier =
        crypto
            .randomBytes(32)
            .toString("base64url");

    // ---------------------------------------------
    // PKCE CODE CHALLENGE
    // ---------------------------------------------

    const codeChallenge =
        crypto
            .createHash("sha256")
            .update(codeVerifier)
            .digest("base64url");

    // ---------------------------------------------
    // STATE
    // ---------------------------------------------

    oauthState =
        crypto
            .randomBytes(32)
            .toString("hex");

    // ---------------------------------------------
    // AUTHORIZATION URL
    // ---------------------------------------------

    const params =
        new URLSearchParams({

            response_type:
                "code",

            client_id:
                CLIENT_ID,

            redirect_uri:
                OAUTH_CALLBACK,

            scope:
                SCOPES.join(" "),

            code_challenge:
                codeChallenge,

            code_challenge_method:
                "S256",

            state:
                oauthState

        });

    const authURL =
        "https://id.kick.com/oauth/authorize?" +
        params.toString();

    console.log("");
    console.log(
        "======================================"
    );
    console.log(
        "KICK OAUTH"
    );
    console.log(
        "======================================"
    );
    console.log(authURL);
    console.log(
        "======================================"
    );
    console.log("");

    res.redirect(authURL);

});

// =====================================================
// OAUTH CALLBACK
// =====================================================

app.get("/kick/callback", async (req, res) => {

    try {

        const {
            code,
            state,
            error,
            error_description
        } = req.query;

        // ---------------------------------------------
        // OAUTH ERROR
        // ---------------------------------------------

        if (error) {

            console.log(
                "Kick OAuth error:",
                error,
                error_description || ""
            );

            return res.status(400).send(`
                <h1>Kick OAuth Error</h1>
                <p>${error}</p>
                <p>${error_description || ""}</p>
            `);

        }

        // ---------------------------------------------
        // CHECK CODE
        // ---------------------------------------------

        if (!code) {

            return res.status(400).send(
                "Kick did not return an authorization code."
            );

        }

        // ---------------------------------------------
        // CHECK STATE
        // ---------------------------------------------

        if (
            !state ||
            !oauthState ||
            state !== oauthState
        ) {

            console.log(
                "Invalid OAuth state."
            );

            return res.status(400).send(
                "Invalid OAuth state."
            );

        }

        // ---------------------------------------------
        // CHECK PKCE
        // ---------------------------------------------

        if (!codeVerifier) {

            return res.status(400).send(
                "Missing PKCE code verifier."
            );

        }

        console.log("");
        console.log(
            "Kick authorization successful."
        );

        // ---------------------------------------------
        // EXCHANGE CODE
        // ---------------------------------------------

        const tokenBody =
            new URLSearchParams({

                grant_type:
                    "authorization_code",

                client_id:
                    CLIENT_ID,

                client_secret:
                    CLIENT_SECRET,

                redirect_uri:
                    OAUTH_CALLBACK,

                code:
                    code,

                code_verifier:
                    codeVerifier

            });

        const tokenResponse =
            await fetch(
                "https://id.kick.com/oauth/token",
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/x-www-form-urlencoded"

                    },

                    body:
                        tokenBody

                }
            );

        const tokenText =
            await tokenResponse.text();

        console.log(
            "TOKEN STATUS:",
            tokenResponse.status
        );

        console.log(
            "TOKEN RESPONSE:",
            tokenText
        );

        if (!tokenResponse.ok) {

            return res.status(500).send(`
                <h1>Kick Token Error</h1>
                <pre>${tokenText}</pre>
            `);

        }

        const tokenData =
            JSON.parse(tokenText);

        accessToken =
            tokenData.access_token;

        refreshToken =
            tokenData.refresh_token;

        if (!accessToken) {

            throw new Error(
                "Kick did not return an access token."
            );

        }

        console.log("");
        console.log(
            "======================================"
        );
        console.log(
            "ACCESS TOKEN RECEIVED"
        );
        console.log(
            "======================================"
        );

        console.log(
            "Scope:",
            tokenData.scope
        );

        console.log(
            "Expires:",
            tokenData.expires_in
        );

        console.log(
            "======================================"
        );

        // =================================================
        // GET AUTHENTICATED USER
        // =================================================

        const user =
            await getCurrentUser(
                accessToken
            );

        console.log("");
        console.log(
            "Authenticated Kick account:"
        );

        console.log(
            JSON.stringify(
                user,
                null,
                2
            )
        );

        // =================================================
        // GET CHANNEL
        // =================================================

        const channel =
            await getChannel(
                accessToken
            );

        console.log("");
        console.log(
            "Channel:"
        );

        console.log(
            JSON.stringify(
                channel,
                null,
                2
            )
        );

        const broadcasterID =
            channel.broadcaster_user_id;

        console.log("");
        console.log(
            "Broadcaster ID:",
            broadcasterID
        );

        // =================================================
        // SUBSCRIBE
        // =================================================

        const subscription =
            await subscribeToGiftSubs(
                accessToken,
                broadcasterID
            );
const resubSubscription =
    await subscribeToResubs(
        accessToken,
        broadcasterID
    );
	console.log("Resub subscription:", resubSubscription);
console.log("Gift subscription:", subscribeToGiftSubs);
        console.log("");
        console.log(
            "======================================"
        );
        console.log(
            "SUBSCRIPTION RESULT"
        );
        console.log(
            "======================================"
        );

        console.log(
            JSON.stringify(
                subscription,
                null,
                2
            )
        );

        console.log(
            "======================================"
        );

        res.send(`
            <html>
            <body style="font-family:Arial">

                <h1>Kick Connected!</h1>

                <p>
                    Account:
                    <strong>${user.username}</strong>
                </p>

                <p>
                    Channel:
                    <strong>${CHANNEL_NAME}</strong>
                </p>

                <p>
                    Broadcaster ID:
                    <strong>${broadcasterID}</strong>
                </p>

                <p>
                    Gift-sub webhook subscription created.
                </p>

                <p>
                    Webhook:
                    <strong>${WEBHOOK_URL}</strong>
                </p>

                <p>
                    You can close this window.
                </p>

            </body>
            </html>
        `);

        // Clear one-time OAuth values
        oauthState = null;
        codeVerifier = null;

    }
    catch (err) {

        console.error(
            "OAuth callback error:",
            err
        );

        res.status(500).send(`
            <h1>Error</h1>
            <pre>${err.stack || err}</pre>
        `);

    }

});

// =====================================================
// GET CURRENT USER
// =====================================================

async function getCurrentUser(token) {

    const response =
        await fetch(
            "https://api.kick.com/public/v1/users",
            {

                headers: {

                    Authorization:
                        `Bearer ${token}`,

                    Accept:
                        "application/json"

                }

            }
        );

    const text =
        await response.text();

    console.log(
        "USER STATUS:",
        response.status
    );

    console.log(
        "USER RESPONSE:",
        text
    );

    if (!response.ok) {

        throw new Error(
            "Could not get authenticated Kick user."
        );

    }

    const result =
        JSON.parse(text);

    if (
        !result.data ||
        !result.data.length
    ) {

        throw new Error(
            "Kick returned no authenticated user."
        );

    }

    return result.data[0];

}

// =====================================================
// GET CHANNEL
// =====================================================
async function Sql_GetAllUsers(dbName) {
  try {
    const [rows] = await pool.query('SELECT * FROM `' + dbName +"`");

//console.log(rows);

return rows;

  } catch (err) {
	console.log(err);
	
	return ("something went wrong")
  }
}
async function getChannel(token) {

    const url =
        "https://api.kick.com/public/v1/channels" +
        "?slug=" +
        encodeURIComponent(CHANNEL_NAME);

    const response =
        await fetch(
            url,
            {

                headers: {

                    Authorization:
                        `Bearer ${token}`,

                    Accept:
                        "application/json"

                }

            }
        );

    const text =
        await response.text();

    console.log(
        "CHANNEL STATUS:",
        response.status
    );

    console.log(
        "CHANNEL RESPONSE:",
        text
    );

    if (!response.ok) {

        throw new Error(
            "Could not get channel."
        );

    }

    const result =
        JSON.parse(text);

    if (
        !result.data ||
        !result.data.length
    ) {

        throw new Error(
            `Channel not found: ${CHANNEL_NAME}`
        );

    }

    return result.data[0];

}

async function subscribeToGiftSubs(token, broadcasterID) {

    const body = {
        broadcaster_user_id: Number(broadcasterID),
        method: "webhook",

        events: [
            {
                name: "channel.subscription.gifts",
                version: 1
            },
            {
                name: "channel.subscription.renewal",
                version: 1
            },
            {
                name: "channel.subscription.new",
                version: 1
            }
        ]
    };

    console.log("SUBSCRIBING TO KICK EVENTS");

    const response = await fetch(
        "https://api.kick.com/public/v1/events/subscriptions",
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                Accept: "application/json"
            },
            body: JSON.stringify(body)
        }
    );

    const result = await response.text();

    console.log("STATUS:", response.status);
    console.log("RESPONSE:", result);

    if (!response.ok) {
        throw new Error(
            `Kick subscription failed: ${response.status} ${result}`
        );
    }

    return result ? JSON.parse(result) : {};
}

// =====================================================
// SUBSCRIBE TO GIFTED SUBSCRIPTIONS
// =====================================================

async function subscribeToGiftSubs2( token,broadcasterID) {

    // IMPORTANT:
    //
    // Current Kick event name:
    //
    // channel.subscription.gifts
    //
    // NOT:
    //
    // channel.subscription.gifted

    const body = {

        broadcaster_user_id:
            Number(broadcasterID),

        method:
            "webhook",

        events: [

            {

                name:
                    "channel.subscription.gifts",

                version:
                    1

            }

        ]

    };

    console.log("");
    console.log(
        "======================================"
    );
    console.log(
        "SUBSCRIBING TO GIFT SUB EVENTS"
    );
    console.log(
        "======================================"
    );

    console.log(
        JSON.stringify(
            body,
            null,
            2
        )
    );

    const response =
        await fetch(
            "https://api.kick.com/public/v1/events/subscriptions",
            {

                method:
                    "POST",

                headers: {

                    Authorization:
                        `Bearer ${token}`,

                    "Content-Type":
                        "application/json",

                    Accept:
                        "application/json"

                },

                body:
                    JSON.stringify(body)

            }
        );

    const text =
        await response.text();

    console.log("");
    console.log(
        "SUBSCRIPTION STATUS:",
        response.status
    );

    console.log(
        "SUBSCRIPTION RESPONSE:",
        text
    );

    if (!response.ok) {

        throw new Error(
            `Kick subscription failed: ${response.status} ${text}`
        );

    }

    return JSON.parse(text);

}

// =====================================================
// LIST SUBSCRIPTIONS
// =====================================================
async function subscribeToResubs(accessToken, broadcasterID) {

    const response = await fetch(
        "https://api.kick.com/public/v1/events/subscriptions",
        {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                broadcaster_user_id: Number(broadcasterID),
                events: [
                    {
                        name: "channel.subscription.renewal",
                        version: 1
                    }
                ],
                method: "webhook"
            })
        }
    );

    return await response.json();
}

app.get(
    "/kick/subscriptions",
    async (req, res) => {

        try {

            if (!accessToken) {

                return res.status(401).json({
                    error:
                        "Not authenticated with Kick."
                });

            }

            const response =
                await fetch(
                    "https://api.kick.com/public/v1/events/subscriptions",
                    {

                        headers: {

                            Authorization:
                                `Bearer ${accessToken}`,

                            Accept:
                                "application/json"

                        }

                    }
                );

            const text =
                await response.text();

            console.log(
                "SUBSCRIPTIONS:",
                text
            );

            res
                .status(response.status)
                .send(text);

        }
        catch (err) {

            console.error(err);

            res.status(500).json({
                error:
                    err.message
            });

        }

    }
);

// =====================================================
// KICK WEBHOOK
// =====================================================
app.get("/kick/webhook", (req, res) => {
    res.send("Kick webhook is online. Waiting for POST events.");
	
	

});

app.post(
    "/kick/webhook",
    async (req, res) => {
var fdate=months[date.getMonth()] + "-" + date.getDate();

        console.log("");
        console.log(
            "======================================"
        );
        console.log(
            "KICK WEBHOOK"
        );
        console.log(
            "======================================"
        );

        const eventType =
            req.headers[
                "kick-event-type"
            ];

        const version =
            req.headers[
                "kick-event-version"
            ];

        const messageID =
            req.headers[
                "kick-event-message-id"
            ];

        console.log(
            "Event:",
            eventType
        );

        console.log(
            "Version:",
            version
        );

        console.log(
            "Message ID:",
            messageID
        );

        console.log(
            "Headers:",
            req.headers
        );

        console.log(
            "Body:",
            JSON.stringify(
                req.body,
                null,
                2
            )
        );

        // Acknowledge immediately.
        res.sendStatus(200);

        // =================================================
        // GIFTED SUBS
        // =================================================
if(eventType ==="channel.subscription.renewal" ){
	 const data = req.body;
	console.log(data)
	
}
        else if (
            eventType ===
            "channel.subscription.gifts"
        ) {

            const data =
                req.body;

            console.log("");
            console.log(
                "######################################"
            );

            console.log(
                "          GIFTED SUB!"
            );

            console.log(
                "######################################"
            );
const gifter_username = data.gifter?.username || "Unknown";

/*            console.log(
                "Gifter:",
                data.gifter?.username ||
                "Unknown"
            );
 console.log(
                "Number of gifted subs:",
                data.giftees?.length ||
                0
            );
  */
const numofsubs=data.giftees?.length ||0;
var info= [{username:gifter_username, stickers:numofsubs,stars:numofsubs*10 }]
 //await appendToJsonFile(request,response,fname,data)
 
LogIt(req, res,checkname,info)
            console.log(
                "Recipients:"
            );

            if (
                Array.isArray(
                    data.giftees
                )
            ) {

                for (
                    const giftee
                    of data.giftees
                ) {

                    console.log(
                        " -",
                        giftee.username
                    );

                }

            }

            console.log(
                "Created:",
                data.created_at
            );

            console.log(
                "######################################"
            );

            return;

        }

        // =================================================
        // NEW SUB
        // =================================================

        else  if (
            eventType ===
            "channel.subscription.new"
        ) {

            console.log(
                "NEW SUB:"
            );

            const data = req.body;
            var gifter_username =data.subscriber?.username;
	
//var kicks=[{username:data.sender.username,stars:tota;stars,sticker:data.gift.amount,id:"kick-bot",etad:fdate}];
	
var info= [{username:gifter_username, stickers:1,stars:10,id:"kick-bot",etad:fdate }]
//LogIt(req, res,checkname,info)
 
LogIt(req, res,checkname,info)			
//add code for new SUB
            return;

        }

        // =================================================
        // CHAT
        // =================================================

        if (
            eventType ===
            "chat.message.sent"
        ) {

            console.log(
                data.sender?.username,
                ":",
                data.content
            );

            return;

        }

        // =================================================
        // UNKNOWN EVENT
        // =================================================
	if(eventType==="kicks.gifted"){
		   const data =
                req.body;
		console.log(data.sender.username +" : "+data.gift.amount);
		
		var fsname="./logs/kicks_"+months[date.getMonth()]+date.getDate+".json";
		ensureFile(fsname);
		var totalstars=data.gift.amount *10;
	

	var kicks=[{username:data.sender.username,stars:totalstars,sticker:data.gift.amount,id:"kick-bot",etad:fdate}];                         
		/*
		 let newData = {
  username:usr,
  stars:sar,
  stickers:stick,
  etad:fdate,
  id:plat
};
LogIt(req, res,checkname,info)
		*/
		LogIt(req,res,fsname,kicks)
	return; 
	
	}
        console.log(
            "Unhandled Kick event:",
            eventType
        );

    }
);

// =====================================================
// START
// =====================================================

app.listen(
    PORT,
    () => {

        console.log("Kick server running in the back");
    }
);


/* End of kick stuff*/


async function ensureFile(filePath, content){ 
const fs2 = require('fs').promises;
const path2 = require('path');
content=JSON.stringify(content);

  try {
    // 1. Ensure the parent directory exists first
    const dir = path2.dirname(filePath);
    await fs2.mkdir(dir, { recursive: true });

    // 2. Create the file ONLY if it doesn't exist
    // 'wx' flag: open for writing, fails if path exists
    await fs2.writeFile(filePath, content, { flag: 'wx' });
    console.log('File created successfully.');
  } catch (err) {
    if (err.code === 'EEXIST') {
      console.log('File already exists. No action taken.');
    } else {
      console.error('An error occurred:', err);
    }
  }
}

async function ensureFile3(filePath, content) {

  if (fileCache.has(filePath)) return;

  const dir = path3.dirname(filePath);
  await fs3.mkdir(dir, { recursive: true });

  try {
    await fs3.access(filePath);
  } catch {
    await fs3.writeFile(filePath, JSON.stringify(content));
  }

  fileCache.add(filePath);
}


{}
// Usage

 const fdate2=months[date.getMonth()]+"-"+ date.getDate 
const defaultName=[{
username:"test",
  stars:0,
  stickers:0,
  etad:0
}]
//ensureFile(checkname,defaultName );
//ensureFile(hist,defaultName);

var client_token=''
require('discord-reply');
const Discord = require('discord.js');
const channelID='1277289516515852410';

//console.log(checkname);


//Discord plugin stuff 
const fs2 = require("fs");
app.use(express.json()); 

app.get('/api/pay', (req, res) => {
  

var paymentdate =
    date.getFullYear() + "-" +
    String(date.getMonth() + 1).padStart(2, "0") + "-" +
    String(date.getDate()).padStart(2, "0");
	
var pay = getPaymentsForDate(res,paymentdate);

});

async function getPaymentsForDate(res,datePayment) {

    var date = datePayment;
    var totaldon = 0;
    var numberofDons = 0;

    try {

        // Start of day
        const startOfDay = Math.floor(
            new Date(date + 'T00:00:00Z').getTime() / 1000
        );

        // End of day
        const endOfDay = Math.floor(
            new Date(date + 'T23:59:59Z').getTime() / 1000
        );

        const payments = await stripe.paymentIntents.list({
            created: {
                gte: startOfDay,
                lte: endOfDay
            },
            limit: 100
        });

        numberofDons = payments.data.length;

    //    console.log(`Found ${numberofDons} payments for ${date}`);

        // Add up all payments
        payments.data.forEach(payment => {

         /*  console.log(
                `- ${payment.id}: ${payment.amount / 100} ${payment.currency.toUpperCase()} - {payment.status}`
				
				
            );
				*/
            totaldon += payment.amount / 100;
        });

 //       console.log("Total donations:", totaldon);

        // Send response
        if (numberofDons > 0) {

            return res.status(200).json({
                success: true,
                message: "Your operation was successful!",
                data: {
                    id: 1,
                    user: totaldon,
                    numberOfDonations: numberofDons
                }
            });

        } else {

            return res.status(200).json({
                success: true,
                message: "No donations found",
                data: {
                    id: 1,
                    user: 0,
                    numberOfDonations: 0
                }
            });
        }

    } catch (error) {

        console.error("Stripe Error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}
app.use(express.static('./'));
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  next();
});

app.get('/subfile', (req, res) => {
  fs1.readFile('./sub.txt', 'utf8', (err, data) => {
    if (err) {
      console.error(err);
      res.status(500).send('Error reading file');
      return;
    }
    // Set content type explicitly if needed, although Express often handles it
    res.set('Content-Type', 'text/plain');
    res.send(data);
  });
});

app.listen(8080);
//const coordinator = new FileCoordinator();
const TARGET_FILE = checkname;


app.get('/active',(req,res)=>{
	
var activeUser ="";
	RunningCurrently.forEach((user) =>{
		
//console.log(user.name);
activeUser += user.name+",";

//var checkname2= months[date.getMonth()]+"_"+streamer+"_vipboard2.json";		
		
	}
);
console.log(activeUser);

	res.send(activeUser)
	
});

app.post('/test',(req,res)=>{

/*
return an id if not already on  the list ... if on the list make sure it's the same as the last id. 

*/

	var streamers=req.body.streamer ?? "RoxxieToxxic";
	var addre=req.body.address??null;
	
	var checkname2= months[date.getMonth()]+"_"+streamers+"_vipboard2.json";
	var hist2="history_"+checkname2;
	var addstreamer={name:streamers,address:addre};
	//console.log()
	
	ensureFile(checkname2,defaultName );
	ensureFile(hist2,defaultName);
	console.log(req.body.streamer);
	
		console.log("Length:" + RunningCurrently.length);
	if(RunningCurrently.length >0){
//	console.log("Length:" + RunningCurrently.length);
	
	const checkstraemer= RunningCurrently.findIndex(RunningCurrently=>RunningCurrently.name===streamers);
	if(checkstraemer>-1){
		
		console.log(RunningCurrently);
		res.send("Found");
	}
	else{
		
		RunningCurrently.push(addstreamer);
		res.send("Not found");	
	}
	}
	else{
		
			RunningCurrently.push(addstreamer);
	}
	console.log(RunningCurrently);
	
//	res.send("Thank you!");
	
	
})
app.get('/', (req, res) => {
    res.redirect('./public/nathan/?offline=true');
});
app.post('/data/', (req, res) => {
	console.log(req.body);
	
    res.send("Thank you!");
	
});
// https://api.younow.com/php/api/channel/getSubscribers/channelId=59079307/userId=59079307
app.get("/getSubscribers/:ids",function(req,res){
	
	var url = "https://api.younow.com/php/api/channel/getSubscribers/channelId="+req.params.ids+"/"+"userId="+req.params.ids;
	 getJsonStuffWithoutCookies(url,req,res); 
	
	
})
app.get("/SaveCount/:ids",function(req,res){
	SaveCount(req,res,req.params.ids);
	//console.log();
	
	
});

app.get("/SaveSubs",function(req,res){
	var usr=req.query.usr;
	var nums=req.query.nums;
	
	TopSubs(req,res,usr,nums);
	
})
app.get("/logs",function(req, res){
	listlogs(req,res)
})


app.get("/leaders",function (req,res){
	var leaders= "https://cdn.younow.com/php/api/younow/topBroadcastersLeaderboard/lang=en/locale=en/page=0/periodicity=monthly/records=500";
	
	  getJsonStuff(leaders,req,res); 
	
	
})
//
app.get('/raw',(req,res)=>{
	
//console.log( req.query.url);
getJsonStuff(req.query.url,req,res); 
//res.end();	//  getJsonStuff(getsub,req,res); 
	
})

app.get('/raw2',(req,res)=>{
	
//console.log( req.query.url);
 getJsonStuffWithoutCookies(req.query.url,req,res); 
//res.end();	//  getJsonStuff(getsub,req,res); 
	
})
app.get('/kick/:ids',function (req,res){
	
var getsub ="https://kick.com/api/v2/channels/"+req.params.ids+"/";

	  getJsonStuff(getsub,req,res); 
	
})

app.get('/sub/:ids',function (req,res){
	//https://cdn.younow.com/php/api/channel/getTopSubGifters/channelId=51919855/locale=en/lang=en/numberOfRecords=12
var getsub ="https://cdn.younow.com/php/api/channel/getTopSubGifters/channelId="+req.params.ids+"/locale=en/lang=en/numberOfRecords=12";

	  getJsonStuff(getsub,req,res); 
	
})

app.get('/listsub',function (req,res){
	displaySubList(req,res);
})

app.get('/SubSave/data=:info',function (req,res){

var getsub =req.params.info;
console.log(getsub);

saveSubData(getsub,req,res); 
	
})
//saveSubData(data)
app.get('/stuff2/:userId',function (req,res){
	var userId= req.params.userId;
	var pageNum =1; 
	
	var url ='https://api.younow.com/php/api/channel/getSubscribers/channelId=' + userId + '/startFrom=' + pageNum + '/userId=' + userId
	GetDataClean(url,req,res);
	
	
})
app.get('/quiz/:ids',function (req,res){

var getsub = `https://opentdb.com/api.php?amount=5&category=${req.params.ids}&difficulty=easy&type=multiple` 
	GetDataClean(getsub,req,res); 
	
})


app.get('/info/:path', function(req, res) {
  // console.log('path:'+req.params.path);

var url2= "https://cdn.younow.com/php/api/channel/getInfo/channelId=" + req.params.path; 

   
  getJsonStuff(url2,req,res); 
   
   
});


app.get('/chat/:path',function(req,res){
	
var url3= "https://api.younow.com/php/api/broadcast/info/curId=0/user="+req.params.path;
	
	  getJsonStuff(url3,req,res); 
});
app.get('/tik/',function(req,res){
	res.sendFile("D:/tiktok/logs/json_tiktok_11-10-5_23_2024_healing_tarot_readings.txt")
//app.use(express.static(	path2.join('D:/tiktok/logs/','./log')));
	
})

//https://cdn.younow.com/php/api/broadcast/audience/broadcaster=0/channelId=' + userId + '/start=' + pageNum

app.get('/Guess',(req,res)=>{
	const UserName = req.query.username; // Accesses username
	const Guess = req.query.guess; // Accesses  guess
	//saveGuess(req,res,UserName,Guess)
	checkGuess(req,res,UserName,Guess);
	
	
	
});

app.get('/Song',(req,res)=>{
	
	const UserName = req.query.username; // Accesses username
	const Guess = req.query.song; // Accesses  guess
	//saveGuess(req,res,UserName,Guess)
	SongRequest(req,res,UserName,Guess);
	
	
});

function checkGuess(req,res,usr,smun){
	try {
		const data = fs1.readFileSync('./public/Guess2.txt', 'utf8');
		//console.log('File content:', data);
			
			//var temp = data.split(","); 
			checkGuess2(req,res,usr,smun,data);
  
	} catch (err) {
		console.error('Error reading file synchronously:', err);
		res.send("Error");
		
	}
	
}

function checkGuess2(req,res,usr,smun,stuff){
	var output=1; 
	var temp = 	stuff.split(","); 
	
	temp.forEach((element)=>{
		var temp2= element.split(" "); 
		
		if((temp2[1]!=undefined)&&(temp2[0]!=undefined)){
			
			if((temp2[0].includes(usr)!=false)||(temp2[1].includes(smun)!=false)){
				output ="Found"; 
				
			}
		}

	});
if(output!=1)
{
res.send(output); 	
	
}
else{
	saveGuess(req,res,usr,smun);
	
}

}
function TopSubs(req,res,usr,nums){
	
	
	const filePath = './public/'+date.getMonth()+'_TopSubs.txt';
	const dataToAppend = usr+" "+nums +",";

	fs1.appendFile(filePath, dataToAppend, (err) => {
	  if (err) {
		console.error('Error appending to file:', err);
		return;
	  }
	  console.log('Top sub list has been saved!');
	});	
		res.send("Saved");

}
function SongRequest(req,res,usr,song){

	
	const filePath = './public/Song.txt';
	const dataToAppend = usr+" "+song +",";

	fs1.appendFile(filePath, dataToAppend, (err) => {
	  if (err) {
		console.error('Error appending to file:', err);
		return;
	  }
	  console.log('Song has been added');
	});	
		res.send("Saved");

}
function saveGuess(req,res,usr,smun){
	
//const fs = require('fs');
const filePath = './public/Guess2.txt';
const dataToAppend = usr+" "+smun +",";

fs1.appendFile(filePath, dataToAppend, (err) => {
  if (err) {
    console.error('Error appending to file:', err);
    return;
  }
  console.log('Data appended to file successfully.');
});	
	res.send("Saved");
}

function SaveCount(req,res,smun){
	
//const fs = require('fs');
const filePath = './public/count.txt';
const dataToAppend = smun+",";

fs1.appendFile(filePath, dataToAppend, (err) => {
  if (err) {
    console.error('Error appending to file:', err);
    return;
  }
  console.log('Data appended to file successfully.');
});	
	res.send("Saved");
}

app.get('/audience/:path/:nums', function(req, res) {
  // console.log('path:'+req.params.path);

var url2= "https://cdn.younow.com/php/api/broadcast/audience/broadcaster=0/channelId=" + req.params.path+"/start="+ req.params.nums; 

   
  getJsonStuff(url2,req,res); 
   
   
});


app.get('/saveword=:word',function(req,res)
{
saveWord(req.params.word,req,res);	
	
	
	
});

app.get('/username/:path', function(req, res) {
   //console.log('path:'+req.params.path);
   
  showUserOnly(req.params.path,req,res); 
   
   
});
function showUserOnly(username,req,res){
	
	var content2 = fs1.readFileSync("./cards.txt");
	var data2= String(content2);
	var dataarray= data2.split("<br>"); 
	
	var starts= 0; 
	var fulloutput; 
	
	if(data2.includes(username)){
		while(starts < dataarray.length){
		
		var parts= dataarray[starts].split(","); 
		
		
	if(parts[0].includes(username)){
		
		
		//fulloutput=  fulloutput +"<br><span><b>" +  parts[0] + "</b>\t" + parts[1] +"</span>"; 
		fulloutput= fulloutput + " " + parts[0] +"," + parts[1] + "<br>"; 
		
	//console.log( "<br><span><b>" +  parts[0] + "</b>" + parts[1] +"</span>")
	
		
	}
		
		
		starts++
	}
	
		
	}
	else{
		
	
	fulloutput ="<h2>User not found or empty list</h2>"
	}
	

	res.send(fulloutput)
	
	
	
	
	}
function readTextFile(){
	//var fs = require('fs');
	
  const content = fs1.readFileSync("./cards.txt");
  res.write(content);



}
async function displaySubList(req,res){
/*	var fs = require('fs');
	const content = fs.readFileSync("./sub.txt");
	
	res.write(content);
	res.end();
*/
	//res.send("done");

  try {
        const data = await fs1.promises.readFile("sub.txt", "utf8");

        const lines = data
            .split("\n")
            .map(line => line.trim())
            .filter(line => line.length > 0);

        // Convert each line into an object with name + date
        const entries = lines.map(line => {
            const nameMatch = line.match(/^['"]?([^-,]+)-\d+/);
            const dateMatch = line.match(/['"]([^'"]+)['"]/);

            return {
                line,
                name: nameMatch ? nameMatch[1].trim().toLowerCase() : "",
                date: dateMatch
                    ? parseSubDate(dateMatch[1])
                    : 0
            };
        });

        // Sort newest first
        entries.sort((a, b) => b.date - a.date);

        // Remove duplicate names
        // Because newest is first, the first one is always kept
        const seen = new Set();

        const unique = entries.filter(entry => {
            if (!entry.name) return true;

            if (seen.has(entry.name)) {
                return false;
            }

            seen.add(entry.name);
            return true;
        });

        // Return the original lines
        res.type("text").send(
            unique.map(entry => entry.line).join("\n")
        );

    } catch (err) {
        console.error(err);
        res.status(500).send("Error reading subscriptions");
    }	
	
}
function parseSubDate(dateString) {

    dateString = dateString.trim();

    // Convert "September 17-2024" -> "September 17 2024"
    // Convert "March-02-2023" -> "March 02 2023"
    dateString = dateString.replace(/-/g, " ");

    const date = new Date(dateString);

    if (isNaN(date.getTime())) {
        return 0;
    }

    return date.getTime();
}

function fliterOnly(data,res,userTo,userFrom,Card){


var arrayofdata =  data.split("<br>"); 
var  onlyone =  false; 
var i=0;
var output ="" ; 

while(i < arrayofdata.length){
	
	var temp = arrayofdata[i].split(","); 
	
		if(temp[0].includes(userFrom)){

				if((temp[1].trim()===Card)){
					
					//console.log(temp[0]+"" + temp[1] +""  ); 
					if(onlyone !=true){
						output = output + userTo + "," + Card +"<br>"; 				
						onlyone=true; 
					}
					else{
						output = output + temp[0] +"," + temp[1] + "<br>";	
						}
					
				}
				else{
					output = output + temp[0] +"," + temp[1] + "<br>";			
				}
		
		}
		else{
			output = output + temp[0] +"," + temp[1] + "<br>";	
		}
	
	
	i++; 
	
	
}
res.send("done-");
updateCards(output)
//res.write(output); 
// 
		


}
function  convertToJson(UserName,userId,values){

		var newobj = {UserName,userId,values}
		jsonsave = jsonsave+ newobj;
			
		console.log(JSON.stringify(newobj)); 
	
}
function listlogs(req,res){
	const path = require('path');
	const directoryPath = path.join(__dirname, '/	logs');
	var output; 
//passsing directoryPath and callback function
fs1.readdir("./logs", function (err, files) {
    //handling error
    if (err) {
        return console.log('Unable to scan directory: ' + err);
    } 
    //listing all files using forEach
    files.forEach(function (file) {
        // Do whatever you want to do with the file
		
        console.log(file); 
		output = output + file; 
		
		//res.write(file); 
		
    });
});
	console.log(output);
	
	res.send(output);

}
function  updateCards(updatedData){
	
	
	
fs1.writeFile('./cards.txt', updatedData, function (err) {
  if (err) throw err;
  console.log('Saved!');
});
	
}
function saveWord(data,req,res){

var fileName='/hangman_words.txt'
var stuff=data;

fs1.writeFile('./hangman_words.txt', data, function (err) {
  if (err) throw err;
  console.log('Saved!');
});
	
		res.send("done");
}

function saveSubData(data,req,res){
	const fileName =  "./sub.txt";
	var data2 =data +"\r";
	
	
	 fs1.exists(fileName, function (exists) {
        if(exists){}else
        {
            fs1.writeFile(fileName, {flag: 'w+'}, function (err, data2) 
            { 
              
            })
        }
    }
	
	
	);
	
	
	fs1.appendFile(fileName, data2, (err)=>{
		
		if(err){
			console.log(err);
			
		}
		else{
			fs1.readFileSync(fileName);
		
	}
		res.send("has been saved"); 
}
);	
	
}
app.get('/trade', function (request , response){
	
	var UserSending = request.query.UserSending; 
	var UserTo = request.query.UserTo; 
	var cardSend = request.query.card; 
	
	response.header('Content-type', 'text/html');
	var content2 = fs1.readFileSync("./cards.txt");
	var data2= String(content2);
  
	let position = data2.search(UserSending +","+cardSend);
	
	if(position >1){
	
		fliterOnly(data2,response,UserTo,UserSending,cardSend); 		
	}
	else{
		
		response.send("has  not been found");
		
	}

});

app.get('/list', function (request , response){
	
	response.sendFile(__dirname + "/cards.txt");

});
app.get('/files=:path',function(request,response){
	//console.log(request.params);
	response.sendFile(__dirname+"/"+request.params.path+".txt");
	
})
app.get( '/save', function(request,response){
	
	var username = request.query.username; 
	var cardId = request.query.cardId;  
	writeLogTest( username, cardId)
	
	

	
	response.send("has been saved"); 
})


app.get( '/saveLikes', function(request,response){
	
	var username = request.query.username; 
	var likes = request.query.likes;  
	saveLikes( username, likes)
	
	

	
	response.send("has been saved"); 
})

app.get( '/saveData', function(request,response){
	
	var stuff = request.query.str; 
	saveData(stuff)
	
	

	
	response.send("has been saved"); 
})
app.get('/GiveVip',function (request,response){
//http://192.168.1.172:8080/GiveVip?usr=test&to=Hamez&sar=100&stick=1
GiveVip(request,response,request.query.usr,request.query.to,request.query.sar,request.query.stick)
	
}
	)
app.post('/vip',function (request,response){
	var  streamers=request.body.streamer ?? "RoxxieToxxic";
	var platform = request.body.di?? "twitch";
	
//console.log(request.body.name);	

VipSave(request,response,request.body.name,request.body.stars,request.body.stickers,streamers,platform);
	
})

app.get( '/json/:path', function(request,response){
	
	var username = request.query.path; 
	GetUserId(username,request,response)

})

app.get( '/GetUserId', function(request,response){
	
	var username = request.query.username; 
	var testId = GetUserId(username,request,response)

	if(testId  >1){
		console.log(testId);
		
	}
})

function saveLikes(username, likes){


	const fileName =  "./likes.txt";
	var data = "\t "+username +": " + likes +" \r <br> "
	
	 fs1.exists(fileName, function (exists) {
        if(exists){}else
        {
            fs1.writeFile(fileName, {flag: 'wx'}, function (err, data) 
            { 
              
            })
        }
    });
	
	
	fs1.appendFile(fileName, data, (err)=>{
		
		if(err){
			console.log(err);
			
		}
		else{
			fs1.readFileSync(fileName);
		
	}
	
}
);
}

// saveData 

function saveData(stuff){


	const fileName =  "./likes.txt";
	var data = " "+stuff +" \r "
	
	 fs1.exists(fileName, function (exists) {
        if(exists){}else
        {
            fs1.writeFile(fileName, {flag: 'wx'}, function (err, data) 
            { 
              
            })
        }
    });
	
	
	fs1.appendFile(fileName, data, (err)=>{
		
		if(err){
			console.log();
			
		}
		else{
			fs1.readFileSync(fileName);
		
	}
	
}
);
}


function writeLogTest(username,ids){


	const fileName =  "logs/"+username+".txt";
	var data = "\t "+username +"," + ids +" \r <br> "
	
	 fs1.exists(fileName, function (exists) {
        if(exists){}else
        {
            fs1.writeFile(fileName, {flag: 'wx'}, function (err, data) 
            { 
              
            })
        }
    });
	
	
	fs1.appendFile(fileName, data, (err)=>{
		
		if(err){
			console.log();
			
		}
		else{
			fs1.readFileSync(fileName);
		
	}
	
}
);
}
async function GiveVip(request,response,usr,to,sar,stick){
	// update name part
	
	var data = fs1.readFileSync("vipboard.json");
	var myObject=[];
	var myObject = JSON.parse(data)
	const foundFromName = myObject.findIndex(p => p.name === usr);
	const foundToName = myObject.findIndex(p => p.name === to);
console.log("Old version");

console.log(myObject);


	// check if  user exist , check if to exist (if not) add , check if  from has amount of stickers othimwise throw error 
	if(foundFromName >=0){
		if((myObject[foundFromName].score >=sar)&&(myObject[foundFromName].stickers>=stick))
		{
			
			if(foundToName >-1){
			
				myObject[foundFromName].stickers =parseInt(foundFromName) - parseInt(stick);
				myObject[foundToName].stickers = parseInt(foundToName) + parseInt(stick);
				
				myObject[foundFromName].score = parseInt(myObject[foundFromName].score) - parseInt(sar) 	
				myObject[foundToName].score = parseInt(myObject[foundToName].score) + parseInt(sar) ;
				//console.log(myObject);
				//response.send("Updated");
			
			saveVipBoard(request,response,myObject,"Updated",checkname);

							}
			else{
				myObject[foundFromName].stickers =parseInt(foundFromName) - parseInt(stick);
				myObject[foundFromName].score = parseInt(myObject[foundFromName].score) - parseInt(sar) 	
				let newData = {
								name:to,
								score:sar,
								stickers:stick
							};
				myObject.push(newData);
				
				//console.log(myObject);
				//response.send("Added new ");
				
			saveVipBoard(request,response,myObject,"Added New",checkname2); //changed hime
			
			}
			
		}
		else{
			
			//throw error
			response.send("Sender does not have enough stars!");
			
		}
	}
	else{
		
		//throw error user does not exist 
		response.send("User does not exist."); 
	}
	
}
async function saveHistory(data,db){
	//console.log(data);
	
	var data2 = fs1.readFileSync(db);
	try{
	
	var myObject = JSON.parse(data2)||[{}];
	}
	catch(err){
	console.load(err);
	
	}
	myObject.push(data);	
	var newData2 =JSON.stringify(myObject)
	fs1.writeFile(db, newData2, (err) => {
  // Error checking
  if (err) throw err;
  console.log("Logged added");
  
//response.send("New data added");
});


}
async function VipSave(request,response,usr,sar,stick,streamer,plat){

var checkname2= months[date.getMonth()]+"_"+streamer+"_vipboard2.json";
var hist2="history_"+checkname2;
ensureFile(checkname2,defaultName );
ensureFile(hist2,defaultName);
//console.log("Saving to:" +checkname2);
try{
	var data = fs1.readFileSync(checkname2);
	VipSave2(request,response,usr,sar,stick,streamer,plat)

}
catch (err) {
    // Handles errors like file not found or permission issues
    console.error('Error reading file:', err)
	response.send(err);
	
  }


}

function makeJsonValid(data,filename){

	const fs = require('fs');
	
	jsonData=data;
	
	try {
	
		const fileContent = fs1.readFileSync(filename, 'utf8');
		jsonData = JSON.parse(fileContent);
			
			return jsonData; 
		} catch (err) {
			
			fs1.writeFileSync(filename, JSON.stringify(defaultName, null, 2));
			return defaultName; 
			
}
	
}

async function VipSave2(request,response,usr,sar,stick,streamer,plat){
	

var checkname2= months[date.getMonth()]+"_"+streamer+"_vipboard2.json";
var hist2="history_"+checkname2;
var fdate=months[date.getMonth()] + "-" + date.getDate();

let newData2 = {
  username:usr,
  stars:sar,
  stickers:stick,
  etad:fdate,
  id:plat
};
//console.log(newData2);

	appendToJsonFile(request,response,checkname2, newData2)
	insertData(request,response,checkname2, newData2)
}
async function VipSave22(request,response,usr,sar,stick,streamer,plat){


var checkname2= months[date.getMonth()]+"_"+streamer+"_vipboard2.json";
var hist2="history_"+checkname2;

console.log("Saving to:" +checkname2);
var data = fs1.readFileSync(checkname2);
var fdate=months[date.getMonth()] + "-" + date.getDate();

var myObject=[];
var name=usr;

//console.log("precrash " +data )
try{
myObject = JSON.parse(data)
console.log(myObject)

}
catch (error) {
    if (error instanceof SyntaxError) {
        console.error("Caught expected JSON error:", error.message);
        // Error message will be: "Unexpected end of JSON input"
    } else {
        throw error; // Re-throw if it's a different type of error
    }
	
}	
var foundName;
if((typeof myObject==='object') && (myObject !==null))
{
 foundName= myObject.findIndex(p => p.username === usr);
}
else{
	foundName =-1;
	myObject = [{}];
	
}
console.log(myObject);

 if(foundName>-1){
	 // update 
myObject[foundName].stars =sar;	 
myObject[foundName].stickers =stick;	 
myObject[foundName].etad= fdate; 
myObject[foundName].id=plat;
 let newData2 = {
  username:usr,
  stars:sar,
  stickers:stick,
  etad:fdate,
  id:plat
};
let newData= myObject;
 //saveHistory(newData2,hist2);
 }
 else{
// add a new name
// Defining new data to be added
 let newData = {
  username:usr,
  stars:sar,
  stickers:stick,
  etad:fdate,
  id:plat
};
// console.log(newData);
// saveHistory(newData,hist2);
if(Array.isArray(myObject)){
		console.log("Is an array"); 
}
else{
	console.log("Is not an array");
}
// Adding the new data to our object
myObject.push(newData);	 
	 
 }
var newData2 = JSON.stringify(myObject);
/*
try {
  await fs.writeFile(checkname2, newData2);
  //console.log(newData2);
  response.send("New data added");
} catch (err) {
  console.error(err);
  response.status(500).send("File write failed");
}
try{
	await fs.writeFile(checkname2, newData2)
	response.send("Saved");
	
  // Error checking
  ;
}
catch (err){
	
	response.status(500).send("File write failed");
	
}

fs.writeFile(checkname2, newData2, (err) => {
  // Error checking
  if (err) throw err;
response.send("New data added");
});
*/
//console.log(newData2);
fs.writeFile(checkname2, newData2, (err) => {
  // Error checking
  if (err) throw err;
response.send("New data added");
});
}
function saveVipBoard(request,response,myObject,msg,streamdb){
	
	var newData2 = JSON.stringify(myObject);

fs1.writeFile(streamdb, newData2, (err) => {
  // Error checking
  if (err) throw err;
response.send("Status :"+msg );
});

	
}

async function GetUserId(username,req,resp)
{	

var error = false; 
var targetUrl = 'https://api.younow.com/php/api/broadcast/info/curId=0/user=' + username;
var json = fetch ( targetUrl)

        .then (blob => blob.json ())
        .then (data =>
        {
			
		   json = JSON.stringify (data, null, 2);
            let done = JSON.parse (json);
		if(done.errorCode !=102){
			
			
			
		}
		else{
			resp.send(done)
			//console.log(done)
		}
		
				
	
        })
        .catch (e =>
        {
			console.log(e); 
        });
}
async function Retry()
{
    console.log ("Retrying in 5 seconds");
    //AddToChat ("Retrying in 5 seconds", "HelperRobot", "basic", 50250342, 0, 0, false, 0);

    await sleep (5000);
error = false;


}

async function appendToJsonFile(request, response, filePath, newData) {
    // Get the previous operation for this file
    const previous = fileQueues.get(filePath) || Promise.resolve();
    const sf = require("fs/promises");
	
    // Queue this operation after the previous one
    const current = previous.catch(() => {}).then(async () => {
        try {
            let jsonArray=[];

            try {
                const fileContent = await sf.readFile(filePath, "utf8");

                if (fileContent.trim()) {
                    const parsedData = JSON.parse(fileContent);

                    if (Array.isArray(parsedData)) {
                        jsonArray = parsedData;
                    } else if (
                        parsedData &&
                        typeof parsedData === "object"
                    ) {
                        jsonArray = [parsedData];
                    } else {
                        throw new Error(
                            "JSON file must contain an array or object."
                        );
                    }
                }
            } catch (error) {
                if (error.code !== "ENOENT") {
                    throw error;
                }
            }

            // Append the new entry
//            jsonArray.push(newData); 

if (Array.isArray(newData)) {
    jsonArray.push(...newData);
} else {
    jsonArray.push(newData);
}

            // Save the updated file
            await sf.writeFile(
                filePath,
                JSON.stringify(jsonArray, null, 2),
                "utf8"
            );

            /* console.log(
                `[${new Date().toISOString()}] Saved: ${filePath} | Entries: ${jsonArray.length}`
            );
*/

            if (response && !response.headersSent) {
                response.json({
                    success: true,
                    count: jsonArray.length
                });
            }
        } catch (error) {
            console.error(
                `JSON operation failed: ${filePath}`,
                error
            );

            if (response && !response.headersSent) {
                response.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        }
    });

    // Register this operation immediately so the next request waits
    fileQueues.set(filePath, current);

    try {
        await current;
    } finally {
        // Remove the queue entry only when this is still the last job
        if (fileQueues.get(filePath) === current) {
            fileQueues.delete(filePath);
        }
    }
	
	
	
}



async function appendToJsonFile2(request, response, filePath, newData) {
    const sf = require("fs/promises");

    try {
        let jsonArray = [];

        try {
            const fileContent = await sf.readFile(filePath, "utf8");

            if (fileContent.trim()) {
                const parsedData = JSON.parse(fileContent);

                if (Array.isArray(parsedData)) {
                    jsonArray = parsedData;
                } else if (parsedData && typeof parsedData === "object") {
                    // Convert an existing object into an array
                    jsonArray = [parsedData];
                } else {
                    throw new Error("JSON file must contain an array or object.");
                }
            }
        } catch (readError) {
            if (readError.code !== "ENOENT") {
                throw readError;
            }
            // File doesn't exist; start with an empty array
            jsonArray = [];
        }

        // Append the new data
        jsonArray.push(newData);

        // Save the updated JSON array
        await sf.writeFile(
            filePath,
            JSON.stringify(jsonArray, null, 2),
            "utf8"
        );

        console.log("JSON data successfully appended! "+filePath);

        if (response && !response.headersSent) {
            response.json({
                success: true,
                count: jsonArray.length
            });
        }

    } catch (error) {
        console.error("Error handling JSON file:", error);

        if (response && !response.headersSent) {
            response.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
}

async function GetDataClean(urls,req,res){
	
		 var json = fetch ( urls)
        .then (blob => blob.json ())
        .then (data =>
        {
            json = JSON.stringify (data, null, 2);
            let done = JSON.parse (json);
         var test =Object.keys(done);
		 var i =0; 
	
		res.send(done);
			
			
        })
        .catch (e =>
        {
			console.log(e); 
        });
	
	
}
async function getJsonStuffWithoutCookies(targetUrl,req,res){
	
	var json = fetch (targetUrl)
        .then (blob => blob.json ())
        .then (data =>
        {
            json = JSON.stringify (data, null, 2);
            let done = JSON.parse (json);
         var test =Object.keys(done);
		 var i =0; 
	
		res.send(done);
			
			
        })
        .catch (e =>
        {
			console.log(e); 
        });
	
	
}
async function getJsonStuff(targetUrl,req,res){
var cookies2='slt=bd11a427-2fd0-4722-b44f-aeb1b7be2fc0;PHPSESSID=41c1ae87b70725fd1e45ca14a590e07b';

let headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.212 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,/;q=0.8,application/signed-exchange;v=b3;q=0.9","Accept-Language": "en,en-US;q=0.9","Cookie":cookies2}; 
			
	
	//console.log(targetUrl);
	
	 var json = fetch ( targetUrl,{headers})
        .then (blob => blob.json ())
        .then (data =>
        {
            json = JSON.stringify (data, null, 2);
            let done = JSON.parse (json);
         var test =Object.keys(done);
		 var i =0; 
	
		res.send(done);
			
			
        })
        .catch (e =>
        {
			
			console.log(e); 
        });
	
	
}
function Disc(msg,req,res){
const client = new Discord.Client({ intents: [
  Discord.GatewayIntentBits.Guilds,
  Discord.GatewayIntentBits.GuildMessages,Discord.GatewayIntentBits.MessageContent
]}); //creates new client

client.on('ready', () => {
	
 // console.log(`Logged in as ${client.user.tag}!`);
   client.channels.cache.get(channelID).send(msg);
   res.send("done")
   
});
client.login(client_token); //signs the bot in with token

}
async function AddNew2(id,name,stars,stickers){
	//request.query.name,request.query.stars,request.query.stickers
	  try {
        const response = await fetch(serverURL+"vip?di="+id+"&name="+name+"&stars="+stars+"&stickers="+stickers+"&streamer="+tsoh);
		
		
		console.log(serverURL+"vip?di="+id+"&name="+name+"&stars="+stars+"&stickers="+stickers+"&steamer="+tsoh);
		
        const data = await response.text();
		
		console.log(data);
		
	  
    } catch (error) {
        console.error('Error fetching data:', error);
    }
	
}
async function LogIt(request,response,fname,data){

	var data2=JSON.stringify(data);
    await appendToJsonFile(request,response,fname,data)
	// add to sql;
	insertData(request,response,fname,data)
}

async function ifsqlexist(dbname){
	
	var sqlcreate =  "CREATE TABLE "+dbname+" (id2 INT(2) PRIMARY KEY AUTO_INCREMENT,id VARCHAR(200),username VARCHAR(30) NOT NULL UNIQUE,stickers INT null,stars INT NOT NULL,notes VARCHAR(200) NOT NULL, etadVARCHAR(50) NOT NULL)";


  const connection = await mysql.createConnection({
	  host: 'localhost',
	  user: 'root',
	  password: 'james1234',
	  database: 'test',
	  waitForConnections: true,
	  connectionLimit: 10
  });
		
		const [result] = await connection.execute(sqlcreate);
		console.log(results);
		
	
}

async function checkiftest(dbname){
	var sqlifexist = "SHOW TABLES LIKE '" +dbname+"'";

  const connection = await mysql.createConnection({
	  host: 'localhost',
	  user: 'root',
	  password: 'james1234',
	  dwaitForConnections: true,
	  database: 'test',
	  connectionLimit: 10
	  
  });

	  
		try{
			const [result] = await connection.execute(sqlifexist);
		var row =result.length;
		if(row!=0){
			
			return 1 
		}
		else{
			ifsqlexist(dbname);
		
			return 0
		}
		}
		
	catch (err) {
    console.error('Error inserting data:', err);
  } finally {
    // 4. Close the connection
    await connection.end();
  }
  
}


async function insertData(request, response, filepath, data) {

console.log("here");

    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'james1234',
        database: 'test'
    });

    try {


        const createSQL = `
            CREATE TABLE IF NOT EXISTS \`${filepath}\` (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(255),
                stars INT DEFAULT 0,
                stickers INT DEFAULT 0,
                etad INT DEFAULT 0,
                notes TEXT
            )
        `;

        await connection.execute(createSQL);

        // Convert object to array if necessary
        if (!Array.isArray(data)) {
            data = [data];
        }

        // Insert data
        const insertSQL = `
            INSERT INTO \`${filepath}\`
            (username, stars, stickers, etad, notes)
            VALUES (?, ?, ?, ?, ?)
        `;

        for (const user of data) {

            const values = [
                user.username ?? "test",
                user.stars ?? 0,
                user.stickers ?? 0,
                user.etad ?? 0,
                user.notes ?? ""
            ];

            const [result] = await connection.execute(insertSQL, values);
			console.log(" " + filepath+ " " )
            console.log("Inserted successfully:", result.insertId);
        }

    } catch (err) {

        console.error("Database error:", err.message);

    } finally {

        await connection.end();
    }
}

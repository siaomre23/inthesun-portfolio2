const express=require("express");
const path=require("path"),fs=require("fs");
const session=require("express-session");
const helmet=require("helmet");
const rateLimit=require("express-rate-limit");
const multer=require("multer");

const app=express(),ROOT=__dirname,PUBLIC=path.join(ROOT,"public");
const DATA=path.join(ROOT,"data"),DBFILE=path.join(DATA,"site.json");
const UPLOADS=path.join(PUBLIC,"uploads"),PORT=process.env.PORT||3000;
fs.mkdirSync(DATA,{recursive:true});fs.mkdirSync(UPLOADS,{recursive:true});

const seed={
 settings:{siteName:"IN THE SUN",accent:"#C1121F",heroTitle:"AMIREHSAN JILANI",
 heroSubtitle:"Student • Science Enthusiast • Programmer • Lifelong Learner",heroImage:"",email:""},
 content:[
 {id:1,type:"timeline",year:"2018–2022",title:"Photoshop",body:"Learned Photoshop and developed practical skills during school years."},
 {id:2,type:"timeline",year:"8th Grade",title:"Short Film & Screenwriting",body:"Participated in short-film directing activities, created a scenario and wrote plans."},
 {id:3,type:"timeline",year:"9th Grade",title:"Aerospace & Glider Project",body:"Participated in aerospace classes and worked on a glider project that remained unfinished."},
 {id:4,type:"timeline",year:"Olympiad",title:"Astronomy & Astrophysics",body:"Participated in the national Astronomy and Astrophysics Olympiad and passed the first level."},
 {id:5,type:"timeline",year:"Current",title:"Mandegar Alborz",body:"Currently studying at Mandegar Alborz High School and preparing for Konkur."},
 {id:6,type:"education",year:"Current",title:"Mandegar Alborz High School",body:"Currently studying at Mandegar Alborz High School."},
 {id:7,type:"achievement",year:"Olympiad",title:"Astronomy & Astrophysics — Stage 1",body:"Passed the first level of the national Astronomy and Astrophysics Olympiad."},
 {id:8,type:"achievement",year:"Khwarizmi",title:"Mathematics — 2nd at School",body:"Finished second in the mathematics course of the Khwarizmi Science Festival at school."},
 {id:9,type:"skill",title:"Python",body:"Currently learning Python."},
 {id:10,type:"skill",title:"Photoshop",body:"Developed practical Photoshop skills."},
 {id:11,type:"skill",title:"Astronomy & Physics",body:"Academic interests and ongoing study."},
 ...["Physics","Astronomy","Mathematics","Artificial Intelligence","Python","Chess","Rubik's Cube","Classical Guitar","Writing"].map((title,i)=>({id:20+i,type:"interest",title})),
 {id:40,type:"faq",title:"What are you interested in?",body:"I am mainly interested in physics, astronomy, mathematics, science, technology and artificial intelligence."},
 {id:41,type:"faq",title:"What are you currently learning?",body:"I am currently learning Python and classical guitar while continuing to study science and mathematics."}
 ],nextId:100
};
function load(){if(!fs.existsSync(DBFILE)){fs.writeFileSync(DBFILE,JSON.stringify(seed,null,2));return seed}
try{return JSON.parse(fs.readFileSync(DBFILE,"utf8"))}catch{return seed}}
let db=load(); const save=()=>fs.writeFileSync(DBFILE,JSON.stringify(db,null,2));

app.use(helmet({contentSecurityPolicy:false}));
app.use(express.json({limit:"1mb"}));app.use(express.urlencoded({extended:true}));
app.use(rateLimit({windowMs:15*60*1000,max:120,standardHeaders:true,legacyHeaders:false}));
app.use(session({secret:process.env.SESSION_SECRET||"CHANGE_THIS_IN_PRODUCTION",resave:false,saveUninitialized:false,
 cookie:{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",maxAge:8*60*60*1000}}));
app.use(express.static(PUBLIC));
const upload=multer({storage:multer.diskStorage({destination:(_,__,cb)=>cb(null,UPLOADS),
 filename:(_,f,cb)=>cb(null,Date.now()+"-"+f.originalname.replace(/[^a-zA-Z0-9._-]/g,"_"))}),
 limits:{fileSize:10*1024*1024},
 fileFilter:(_,f,cb)=>cb(/^(image\/(jpeg|png|webp|gif)|application\/pdf)$/.test(f.mimetype)?null:new Error("Only images and PDF files are allowed."))});
const auth=(req,res,next)=>req.session.user?next():res.status(401).json({error:"Unauthorized"});

app.get("/api/site",(req,res)=>res.json({settings:db.settings,content:db.content}));
app.get("/api/me",auth,(req,res)=>res.json({username:req.session.user.username}));
app.post("/api/login", (req, res) => {
    console.log("LOGIN ATTEMPT:", req.body);

    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");

    console.log("Username:", username);
    console.log("Password received:", password.length > 0 ? "YES" : "NO");

    if (username === "admin" && password === "change-me") {
        req.session.user = { username: "admin" };

        console.log("LOGIN SUCCESS");

        return res.json({
            ok: true
        });
    }

    console.log("LOGIN FAILED");

    return res.status(401).json({
        error: "Invalid credentials"
    });
});
app.post("/api/logout",(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.post("/api/settings",auth,(req,res)=>{
 for(const k of ["siteName","accent","heroTitle","heroSubtitle","heroImage","email"])
   if(typeof req.body[k]==="string") db.settings[k]=req.body[k];
 save();res.json({ok:true,settings:db.settings});
});
app.post("/api/content",auth,(req,res)=>{const x={...req.body,id:db.nextId++};db.content.push(x);save();res.json({ok:true,item:x})});
app.put("/api/content/:id",auth,(req,res)=>{
 const id=Number(req.params.id),i=db.content.findIndex(x=>x.id===id);
 if(i<0)return res.status(404).json({error:"Not found"});
 db.content[i]={...db.content[i],...req.body,id};save();res.json({ok:true,item:db.content[i]});
});
app.delete("/api/content/:id",auth,(req,res)=>{db.content=db.content.filter(x=>x.id!==Number(req.params.id));save();res.json({ok:true})});
app.post("/api/upload",auth,upload.single("file"),(req,res)=>{
 if(!req.file)return res.status(400).json({error:"No file"});
 res.json({ok:true,url:"/uploads/"+req.file.filename,name:req.file.originalname});
});
app.use((err,req,res,next)=>res.status(400).json({error:err.message}));
app.get("/admin", (req, res) => {
    res.sendFile(path.join(PUBLIC, "admin.html"));
});
app.use((req,res)=>res.status(404).sendFile(path.join(PUBLIC,"404.html")));
app.listen(PORT,()=>console.log("IN THE SUN running on http://localhost:"+PORT));

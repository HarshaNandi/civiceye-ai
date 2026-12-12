import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import OpenAI from 'openai';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const app=express();
const PORT=Number(process.env.PORT||5000);
if(!process.env.JWT_SECRET || process.env.JWT_SECRET.length<24) throw new Error('Set JWT_SECRET to at least 24 characters');
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));
app.use(cors({origin:process.env.CLIENT_ORIGIN||'http://localhost:5173'}));
app.use(express.json({limit:'100kb'}));
app.use('/api',rateLimit({windowMs:15*60*1000,limit:180,standardHeaders:'draft-7',legacyHeaders:false}));
const uploadDir=path.resolve('uploads');fs.mkdirSync(uploadDir,{recursive:true});
app.use('/uploads',express.static(uploadDir));
const categories=['Pothole','Garbage','Waterlogging','Streetlight','Road Damage','Other'];
const statuses=['Reported','In Review','In Progress','Resolved'];
const userSchema=new mongoose.Schema({name:{type:String,required:true,maxlength:80},email:{type:String,unique:true,required:true,lowercase:true},passwordHash:{type:String,required:true},role:{type:String,enum:['citizen','admin'],default:'citizen'}},{timestamps:true});
const issueSchema=new mongoose.Schema({title:{type:String,required:true,maxlength:120},description:{type:String,required:true,maxlength:3000},category:{type:String,enum:categories,required:true},severity:{type:String,enum:['Low','Medium','High'],required:true},status:{type:String,enum:statuses,default:'Reported'},lat:{type:Number,required:true,min:-90,max:90},lng:{type:Number,required:true,min:-180,max:180},address:{type:String,maxlength:250},imageUrl:String,analysisMode:{type:String,default:'keyword_demo'},createdBy:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},history:[{status:String,changedAt:Date,changedBy:{type:mongoose.Schema.Types.ObjectId,ref:'User'}}]},{timestamps:true});
const User=mongoose.model('User',userSchema),Issue=mongoose.model('Issue',issueSchema);
const asyncRoute=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const auth=asyncRoute(async(req,res,next)=>{const token=(req.headers.authorization||'').replace(/^Bearer /,'');try{const data=jwt.verify(token,process.env.JWT_SECRET);req.user=await User.findById(data.id).select('-passwordHash');if(!req.user)return res.status(401).json({error:'Unauthorized'});next()}catch{return res.status(401).json({error:'Unauthorized'})}});
const admin=(req,res,next)=>req.user.role==='admin'?next():res.status(403).json({error:'Admin only'});
const sign=user=>jwt.sign({id:user.id},process.env.JWT_SECRET,{expiresIn:'7d'});
app.post('/api/auth/register',asyncRoute(async(req,res)=>{const {name,email,password}=req.body;if(typeof name!=='string'||!name.trim()||typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<8)return res.status(400).json({error:'Valid name, email and 8+ character password required'});if(await User.exists({email:email.toLowerCase()}))return res.status(409).json({error:'Email already registered'});const user=await User.create({name:name.trim(),email:email.toLowerCase(),passwordHash:await bcrypt.hash(password,12)});res.status(201).json({token:sign(user),user:{id:user.id,name:user.name,role:user.role}})}));
app.post('/api/auth/login',asyncRoute(async(req,res)=>{const user=await User.findOne({email:String(req.body.email||'').toLowerCase()});if(!user||!await bcrypt.compare(String(req.body.password||''),user.passwordHash))return res.status(401).json({error:'Invalid credentials'});res.json({token:sign(user),user:{id:user.id,name:user.name,role:user.role}})}));
app.get('/api/auth/me',auth,(req,res)=>res.json({id:req.user.id,name:req.user.name,role:req.user.role}));
const storage=multer.diskStorage({destination:uploadDir,filename:(req,file,cb)=>cb(null,crypto.randomUUID()+({ 'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'}[file.mimetype]||'.bin'))});
const upload=multer({storage,limits:{fileSize:5*1024*1024},fileFilter:(req,file,cb)=>['image/jpeg','image/png','image/webp'].includes(file.mimetype)?cb(null,true):cb(new Error('JPG, PNG or WebP only'))});
function classify(description){const s=description.toLowerCase();const rules=[['Pothole',['pothole','crater','hole']],['Garbage',['garbage','trash','waste','dump']],['Waterlogging',['flood','waterlog','standing water','drain']],['Streetlight',['streetlight','street light','lamp']],['Road Damage',['road','crack','pavement']]];const category=rules.find(([,words])=>words.some(w=>s.includes(w)))?.[0]||'Other';const severity=/danger|injury|accident|deep|flood|blocked|electrocution/i.test(s)?'High':category==='Other'?'Low':'Medium';return {category,severity,mode:'keyword_demo',note:'Description-only demonstration; no image recognition was performed.'}}
app.post('/api/analyze',auth,upload.single('image'),asyncRoute(async(req,res)=>{
const description=String(req.body.description||'').slice(0,3000);let result=classify(description);
if(process.env.OPENAI_API_KEY&&req.file){try{
const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
const base64=fs.readFileSync(req.file.path).toString('base64');
const response=await client.chat.completions.create({model:process.env.OPENAI_VISION_MODEL||'gpt-4o-mini',response_format:{type:'json_object'},messages:[
{role:'system',content:'Classify a civic issue. Return JSON with category (one of '+categories.join(', ')+'), severity (Low, Medium, High), and note (short). Do not assert facts not visible.'},
{role:'user',content:[{type:'text',text:'Citizen description: '+description},{type:'image_url',image_url:{url:'data:'+req.file.mimetype+';base64,'+base64}}]}]});
const parsed=JSON.parse(response.choices[0].message.content);
if(categories.includes(parsed.category)&&['Low','Medium','High'].includes(parsed.severity))result={category:parsed.category,severity:parsed.severity,mode:'vision_ai',note:String(parsed.note||'AI suggestion; verify before submitting').slice(0,300)};
}catch(err){console.error('Vision analysis failed:',err.message)}}
if(req.file)fs.unlinkSync(req.file.path);
res.json({...result,suggestedTitle:result.category+' reported by resident',generatedComplaint:'Please inspect and address this reported civic issue: '+(description||'Infrastructure problem reported by a resident.')+' Suggested priority: '+result.severity+'. Please verify on site.'});
}));
app.get('/api/issues',asyncRoute(async(req,res)=>{const query={};if(statuses.includes(req.query.status))query.status=req.query.status;if(categories.includes(req.query.category))query.category=req.query.category;if(req.query.mine==='true')return res.status(400).json({error:'Use /api/my/issues for personal reports'});res.json(await Issue.find(query).select('-history -createdBy').sort({createdAt:-1}).limit(200).lean())}));
app.get('/api/my/issues',auth,asyncRoute(async(req,res)=>res.json(await Issue.find({createdBy:req.user.id}).sort({createdAt:-1}).limit(200).lean())));
app.get('/api/stats',asyncRoute(async(req,res)=>{const [total,highPriority,grouped]=await Promise.all([Issue.countDocuments(),Issue.countDocuments({severity:'High',status:{$ne:'Resolved'}}),Issue.aggregate([{$group:{_id:'$status',count:{$sum:1}}}])]);res.json({total,highPriority,byStatus:Object.fromEntries(grouped.map(x=>[x._id,x.count]))})}));
app.post('/api/issues',auth,upload.single('image'),asyncRoute(async(req,res)=>{const {title,description,category,severity,address,analysisMode}=req.body;const lat=Number(req.body.lat),lng=Number(req.body.lng);if(typeof title!=='string'||!title.trim()||title.length>120||typeof description!=='string'||!description.trim()||description.length>3000||!categories.includes(category)||!['Low','Medium','High'].includes(severity)||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180||String(address||'').length>250){if(req.file)fs.unlinkSync(req.file.path);return res.status(400).json({error:'Invalid report fields'})}const issue=await Issue.create({title:title.trim(),description:description.trim(),category,severity,lat,lng,address:String(address||''),imageUrl:req.file?'/uploads/'+req.file.filename:undefined,analysisMode:analysisMode==='vision_ai'?'vision_ai':'keyword_demo',createdBy:req.user.id,history:[{status:'Reported',changedAt:new Date(),changedBy:req.user.id}]});res.status(201).json(issue)}));
app.patch('/api/issues/:id/status',auth,admin,asyncRoute(async(req,res)=>{if(!statuses.includes(req.body.status))return res.status(400).json({error:'Invalid status'});if(!mongoose.isValidObjectId(req.params.id))return res.status(400).json({error:'Invalid issue id'});const issue=await Issue.findByIdAndUpdate(req.params.id,{$set:{status:req.body.status},$push:{history:{status:req.body.status,changedAt:new Date(),changedBy:req.user.id}}},{new:true});if(!issue)return res.status(404).json({error:'Not found'});res.json(issue)}));
app.get('/api/health',(req,res)=>res.json({ok:true}));
app.use((err,req,res,next)=>{if(req.file&&fs.existsSync(req.file.path))fs.unlinkSync(req.file.path);console.error(err);res.status(err.code==='LIMIT_FILE_SIZE'?413:400).json({error:err.code==='LIMIT_FILE_SIZE'?'Image exceeds 5 MB':err.message||'Request failed'})});
await mongoose.connect(process.env.MONGO_URI||'mongodb://127.0.0.1:27017/civiceye');
app.listen(PORT,()=>console.log('CivicEye API http://localhost:'+PORT));
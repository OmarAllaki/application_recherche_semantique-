const multer=require("multer");

const path=require("path");

const storage=multer.diskStorage({

destination(req,file,cb){

cb(null,"uploads/");

},

filename(req,file,cb){

cb(

null,

Date.now()+path.extname(file.originalname)

);

}

});

const fileFilter=(req,file,cb)=>{

const allowed=[

"application/pdf",

"text/plain",

"application/vnd.openxmlformats-officedocument.wordprocessingml.document"

];

if(allowed.includes(file.mimetype))

cb(null,true);

else

cb(new Error("Unsupported file"));

};

module.exports=multer({

storage,

limits:{

fileSize:20*1024*1024

},

fileFilter

});
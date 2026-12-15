import multer from "multer";

const storagefunction = multer.diskStorage({
    destination: function(req,file,callbackfunction) {
        callbackfunction(null,"./public/temp")
    },
    filename: function(req,file,callbackfn) {
        callbackfn(null,file.originalname)
    }
})

export const upload = multer({storage:storagefunction})


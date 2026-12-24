import {v2 as cloudinary} from "cloudinary"
import fs from "fs" // file system from nodejs

cloudinary.config({
    cloud_name: process.env.Cloudinary_Cloud_Name,
    api_key: process.env.Cloudinary_API_key,
    api_secret: process.env.Cloudinary_API_Secret
});

const uploadOnCloudinary = async (localFilePath) =>{
    try{
       if(!localFilePath) return null;
       //uplading file on cloudinary
       const response = await cloudinary.uploader.upload(localFilePath, {
        resource_type:"auto"
       })
      //console.log(response.url,"file is uploaded on cloudinary");
      fs.unlinkSync(localFilePath);
      return response;
    }
    catch(error){
    fs.unlinkSync(localFilePath) //removes the locally saved temporary file as the upload operation failed
    return null;
    }
}

export  {uploadOnCloudinary}
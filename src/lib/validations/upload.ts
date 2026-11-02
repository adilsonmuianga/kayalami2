import 'server-only';
import sharp from 'sharp';
import {ApiError} from '@/server/api';
import {getFileKind} from '@/lib/validations/content';

export async function normalizeImage(bytes:Uint8Array,claimedMime?:string){
 const kind=getFileKind(bytes);
 if(!kind||!kind.mime.startsWith('image/')||(claimedMime&&kind.mime!==claimedMime))throw new ApiError(422,'Usa uma imagem JPG, PNG, WebP ou AVIF válida.');
 try{
  const pipeline=sharp(bytes,{limitInputPixels:40000000,animated:false,failOn:'warning'}).rotate().resize({width:3840,height:3840,fit:'inside',withoutEnlargement:true});
  const normalized=await pipeline.webp({quality:88,effort:4}).toBuffer();
  return {bytes:normalized,mime:'image/webp',extension:'webp'};
 }catch{throw new ApiError(422,'Não foi possível validar a imagem. O ficheiro pode estar danificado ou exceder as dimensões permitidas.');}
}

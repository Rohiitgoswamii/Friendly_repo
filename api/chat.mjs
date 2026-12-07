import {handleApi} from '../server.mjs';

export default function chat(req,res){
  return handleApi(req,res,'/api/chat');
}

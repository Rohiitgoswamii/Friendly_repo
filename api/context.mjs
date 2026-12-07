import {handleApi} from '../server.mjs';

export default function context(req,res){
  return handleApi(req,res,'/api/context');
}

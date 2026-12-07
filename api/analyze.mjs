import {handleApi} from '../server.mjs';

export default function analyze(req,res){
  return handleApi(req,res,'/api/analyze');
}

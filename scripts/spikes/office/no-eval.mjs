import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { files } from './paths.mjs';

/**
 * Both builds of LibreOffice write small functions as text and evaluate them, which our policy
 * forbids. Emscripten has a switch that avoids it, but it needs a build. This writes the same two
 * places by hand, as Emscripten itself writes them with that switch (DYNAMIC_EXECUTION=0), and
 * puts the result in a folder of its own.
 * Usage: node scripts/spikes/office/no-eval.mjs
 */
const INVOKER = `(()=>{
  return function(...values){
    if(values.length>argCount-2)throwBindingError('function '+humanName+' called with '+values.length+' arguments');
    const own=needsDestructorStack?[]:null;
    const wired=[];
    if(isClassMethodFunc)wired.push(argTypes[1]['toWireType'](own,this));
    for(let i=2;i<argCount;i++)wired.push(argTypes[i]['toWireType'](own,values[i-2]));
    const rv=cppInvokerFunc(cppTargetFunc,...wired);
    if(own)runDestructors(own);
    else for(let i=isClassMethodFunc?1:2;i<argCount;i++){
      if(argTypes[i].destructorFunction!==null)argTypes[i].destructorFunction(wired[isClassMethodFunc?i-1:i-2]);
    }
    if(returns)return argTypes[0]['fromWireType'](rv);
  };
})()`;
const CALLER = `((obj,func,destructorsRef,args)=>{
  const values=[];
  let offset=0;
  for(let i=0;i<argCount;i++){
    values.push(types[i].readValueFromPointer(args+offset));
    offset+=types[i].argPackAdvance;
  }
  const rv=kind===1?new func(...values):kind===0?func.call(obj,...values):func.call(...values);
  if(!retType.isVoid)return emval_returnValue(retType,destructorsRef,rv);
})`;

export function withoutEval(text) {
  const swap = (from, to) => {
    if (text.split(from).length !== 2) throw new Error(`Not there exactly once: ${from}`);
    text = text.replace(from, () => to);
  };
  swap(
    'let[args,invokerFnBody]=createJsInvoker(argTypes,isClassMethodFunc,returns,isAsync);args.push(invokerFnBody);',
    '',
  );
  swap('newFunc(Function,args)(...closureArgs)', INVOKER);
  swap('newFunc(Function,params)(...args)', CALLER);
  return text;
}

for (const [folder, name] of [
  ['zeta', 'soffice.js'],
  ['matbee/wasm', 'soffice.js'],
]) {
  const file = path.join(files, folder, name);
  if (!existsSync(file)) continue;
  const target = path.join(files, `${folder.split('/')[0]}-no-eval`);
  mkdirSync(target, { recursive: true });
  writeFileSync(path.join(target, name), withoutEval(readFileSync(file, 'utf8')));
  console.log(`${target}: written`);
}

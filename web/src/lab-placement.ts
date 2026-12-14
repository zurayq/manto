
import {createCatalog} from '../../core/src/catalog.ts';
import {placeCircuit} from '../../core/src/place.ts';
import {verifyPlacement} from '../../core/src/verify.ts';
import type {Circuit} from '../../core/src/circuit.ts';
import and2 from '../../catalog/parts/SN74LS08N.json';
import and3 from '../../catalog/parts/SN74LS11N.json';
import xor from '../../catalog/parts/SN74LS86AN.json';
import nand from '../../catalog/parts/SN74LS00N.json';
import inv from '../../catalog/parts/SN74LS04N.json';
import nor from '../../catalog/parts/CD4001BE.json';
import or2 from '../../catalog/parts/SN74LS32N.json';
import spdt from '../../catalog/parts/EG1218.json';
export const catalog=createCatalog([and2,and3,xor,nand,inv,nor,or2,spdt],{minReviews:2});
export function prepare(circuit:Circuit){
 const placement=placeCircuit(circuit,catalog);
 const issues=verifyPlacement(circuit,catalog,placement);
 if(issues.length)throw new Error(issues[0].message);
 return {circuit,placement};
}

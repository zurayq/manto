import type {Bit,Signals} from './lab-data.ts';

type LabCase = {inputs:Signals; outputs:Record<string,Bit>};

// A short bench check with the expected result written independently of the simulator.
export const labExamples: Readonly<Record<number,LabCase>> = {
  8:{inputs:{A:1,B:1},outputs:{S:0,Co:1}},
  9:{inputs:{A:1,B:1,Ci:0},outputs:{S:0,Co:1}},
  10:{inputs:{A:1,B:0},outputs:{D0:0,D1:0,D2:1,D3:0}},
  11:{inputs:{In:1,AB:1,C:0,D:1},outputs:{X:0,Y:0,Z:1,W:1}},
  12:{inputs:{R:1,S:0},outputs:{Q:1,Qn:0}},
  13:{inputs:{D:1,Clk:1},outputs:{Q:0,Qn:1}},
};

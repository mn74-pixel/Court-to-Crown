# Court motion capture

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.
BVH conversion by Bruce Hahne (cgspeed).
[Dataset](https://github.com/una-dinosauria/cmu-mocap/tree/09a07f54f3bbb58797325f009282d0b2048a2871/data)
and [usage notes](https://github.com/Shriinivas/cmubvh).

From the repository root, place 008/08_01.bvh, 009/09_01.bvh and
006/06_02.bvh as 08.bvh, 09.bvh and 06_02.bvh in an external working folder.
Run Blender 5.2 in background with --factory-startup -P tools/capture.py -- /absolute/working/folder.
The script writes the IK study Court.blend, intermediate JSON and the sampled
controls in motion.js. The first 32 frames show walking and 41–73 show running.
Other actions use additive curves on separate control objects and game IK.
The offline bake uses millimetres and milliradians. No BVH parser runs on the phone.

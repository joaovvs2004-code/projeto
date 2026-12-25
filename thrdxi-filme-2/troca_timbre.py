"""Põe o timbre do narrador (timbre.wav) em outra fala: python troca_timbre.py fala.wav ...  ->  fala-timbre.wav
Pede chatterbox-tts; baixa 1 GB na primeira vez."""
import sys
from pathlib import Path

import soundfile as sf
import torch
from chatterbox.models.s3gen import S3Gen
from chatterbox.vc import ChatterboxVC
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file

torch.manual_seed(7)
gerador = S3Gen()
gerador.load_state_dict(load_file(hf_hub_download('ResembleAI/chatterbox', 's3gen.safetensors')), strict=False)
vc = ChatterboxVC(gerador.eval(), 'cpu')
vc.set_target_voice(Path(__file__).with_name('timbre.wav'))
for f in map(Path, sys.argv[1:]):
    sf.write(f.with_name(f.stem + '-timbre.wav'), vc.generate(f)[0].numpy(), vc.sr)

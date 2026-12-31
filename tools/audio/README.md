# Offline score previews

Generate an original instrumental cue with [ACE-Step 1.5](https://github.com/ace-step/ACE-Step-1.5) using the [acestep.cpp](https://github.com/ServeurpersoCom/acestep.cpp) CPU backend. This is an optional authoring tool. The browser never runs the model.

The Linux build uses Git, CMake and a C++17 compiler. Run these commands outside the game checkout.

```sh
git clone https://github.com/ServeurpersoCom/acestep.cpp.git
cd acestep.cpp
git checkout dea01b490beb0a58dfd6d4b8d37bfb8392236176
git submodule update --init --recursive
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DGGML_BLAS=OFF -DGGML_NATIVE=ON
cmake --build build --target ace-synth -j2
export ACE_STEP_DIR="$PWD"
```

Place these three files from the [GGUF model repository](https://huggingface.co/Serveurperso/ACE-Step-1.5-GGUF/tree/main) in `$ACE_STEP_DIR/models`. The direct instrumental workflow uses about 2.6 GB of weights and skips the optional language model.

- `Qwen3-Embedding-0.6B-Q8_0.gguf`
- `acestep-v15-turbo-Q4_K_M.gguf`
- `vae-BF16.gguf`

From the game checkout, render into a new directory outside the repository.

```sh
tools/audio/render_score.sh "$HOME/launch-window"
```

The folder contains the request and a 48 kHz stereo WAV. To try another cue, copy `launch-window.json`, change the description, duration and seed, then pass that JSON file as the second argument with a fresh output directory.

In game modes with the **Audio** panel, select **Your music** to audition the file. **Use game music** restores the standard score. The custom file is stored locally in that browser when storage is available. Keep unreviewed tracks, build outputs and model weights outside the public repository.

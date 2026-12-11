# Beyond the Homogeneity Wall

A System-Level Perspective on Emerging Accelerators for Heterogeneous Agent Serving Clusters

[Read the paper (PDF)](QuettaSim-arXiv.pdf)

## Abstract

Over the past three years, academic researchers have proposed more than 150 accelerator designs for AI inference, and 48 hardware vendors and startups have announced approximately 500 accelerators.[^abstract-1] Few studies, however, examine how these accelerators can provide meaningful returns in large, interconnected serving systems.

To this end, we present QuettaSim, a composable framework for cluster-scale LLM serving simulation that enables system-level evaluation of existing and new accelerators. QuettaSim can extrapolate from a small set of kernel-level measurements to predict end-to-end latency, throughput, power, and cost[^abstract-2] for realistic multi-turn workloads. Moreover, QuettaSim automatically explores system-level optimizations such as different parallelization strategies, hierarchical KV caching, PD/AF/PDAF disaggregation, and speculative decoding.

We validate QuettaSim using real-world measurements in three dimensions: (1) diverse hardware, with 10,000+ profiling runs covering 16 device types from 5 different vendors; (2) large-scale systems, including a production-scale 96-GPU cluster; and (3) real human-agent traces spanning 6 different task types (e.g., coding, personal assistant, etc.) and multiple modalities, including language, image, video, and speech generation. We then scale QuettaSim to simulate more than 100 types of accelerators, including commercially available and emerging hardware, using their official released specifications.

Our large-scale simulations yield several surprising insights, most notably the identification of a fundamental performance limit for clusters built from a single hardware type today, a phenomenon we term the *homogeneity wall*. Through extensive quantitative analysis, we demonstrate that a heterogeneous frontier, where different devices are used for distinct serving stages, can significantly surpass this limit, achieving substantial performance gains over homogeneous deployments.

[^abstract-1]: We surveyed architecture and hardware papers and research blogs for academic designs, and vendor blogs, announcements, and chip specifications for industry designs.
[^abstract-2]: Hourly cluster cost is the sum of the hourly rates of all deployed accelerators.

## Hardware coverage and experiment scale

- **100+ accelerator types simulated** from published specifications.
- **16 device types from 5 vendors** covered by **10,000+ profiling runs**.
- **8 platforms in serving validation** across NVIDIA (RTX PRO 6000, H200, B200, B300), AMD (MI300X, MI355X), AWS (Trn1), and Cerebras (CS-3).
- **96 GPUs across 12 nodes** in the largest measured cluster.
- **26 heterogeneous runs** across three GPU pairings, each tested in both prefill/decode directions.

## What can QuettaSim simulate?

QuettaSim predicts serving latency, throughput, power, and hourly cluster cost for a given workload, hardware mix, and serving strategy.

- **Place each stage on the right hardware.** Compare colocated serving with prefill–decode and attention–FFN splits, or combine both splits. Choose the devices and parallelism for each pool.
- **Evaluate accelerators from specs or profiles.** Use datasheet compute and bandwidth for a roofline estimate, or calibrate architecture-aware models of GPUs, NPUs, and wafer-scale accelerators with kernel measurements.
- **Replay multi-turn and multimodal workloads.** Run vLLM or vLLM-Omni scheduling on the simulation clock. Each reply determines when the next agent turn arrives. Compare batching, hierarchical KV caching, and speculative decoding.
- **Account for communication and contention.** Model the interconnect within and between pools. Collectives, activation transfers, and KV-cache handoffs compete for bandwidth and can delay the next batch.

## One request, two device pools

In prefill–decode disaggregation, the prefill pool processes the prompt and builds its key–value (KV) cache. The cache crosses the link once per request. The decode pool then reuses it as it generates successive tokens. QuettaSim accounts for both the transfer and the work on each device.

## What is the homogeneity wall?

Raising the generation speed per user changes which hardware can serve a request economically. Prefill processes many prompt tokens in parallel and can make good use of GPU compute. Fast decode needs enough memory bandwidth to read weights and cached state for each new token. The paper gives Cerebras CS-3 as an example. It can sustain fast decode, yet using it for prefill costs more per input token than using GPUs for that stage.

A homogeneous cluster must make one accelerator choice for both jobs, even when prefill and decode have separate pools. Fix the model and workload, then raise the minimum output tokens/s per user. At each target, keep the highest total tokens per dollar among the single-type deployments that still qualify. Those best values trace the **homogeneity wall** in Fig. 1c. As the speed requirement rises, economical configurations drop out.

A mixed cluster can use the high-bandwidth device only where it pays off. In the AWS–Cerebras design, Trainium handles prefill and sends the prompt’s KV cache to CS-3 for decode. Such a placement **crosses the wall** when, after accounting for the handoff, it serves more total tokens per dollar at the same per-user speed target.

### Crossing the wall on existing hardware

For Qwen3.8-Flash-Next on SWE-bench, the paper’s comparison of 16 existing device types sets a target of **1,500 output tokens/s per user**. The best single-type cluster delivers **164,000** total tokens per dollar. The best mixed cluster delivers **1.51 million** at that target, or **9.2×** as many.

[Explore Figure 1c and select individual Pareto points](../index.html#fig1c). Each staircase shows the highest estimated total tokens per dollar among configurations meeting or exceeding the selected P50 interactivity target. The heterogeneous frontier includes projected devices. The figure estimates total tokens using 62.58 total tokens per output token.

The top edge of the brick wall is the best efficiency achievable with one accelerator type at each speed target. At 250 output tokens/s per user, the arrow shows how much higher the heterogeneous frontier reaches.

Across nine model–workload combinations, heterogeneous deployments improve tokens per dollar by 28.1% on average over the interactivity range shared by all nine.

## Future technologies

### Processing-in-memory · Decode expert FFNs

![GPU and PIM split decode operators over CXL. Prefill and the remaining decode work stay on the GPU.](future/pim-disaggregation.svg)

During decode, only a few tokens may reach each expert. Reading its weights can then take more time than computing its output. The best GPU–PIM placement runs the expert feed-forward networks near their weights and leaves prefill and the rest of decode on the GPU.

**About 4×** as many tokens per dollar as GPU-only serving for GLM-5.3 on B200 in this simulation. 

![PIM placement frontiers for Qwen3.8, DeepSeek-V4.1, and GLM-5.3](future/fig11-pim.png)

[Figure 11 in the paper](QuettaSim-arXiv.pdf#page=10)

### Optical computing · Prefill matrix multiplications

![Each optical engine exchanges activations with a prefill GPU. In the Qwen and DeepSeek experiments, four prefill GPUs hand the KV cache to four decode GPUs.](future/optical-disaggregation.svg)

The GPU sends input activations to the optical engine and receives the result of each matrix multiplication. Offloading saves time only when the faster computation pays for that round trip. Decode remains limited by memory bandwidth in these configurations.

**Up to 25%** more output tokens per dollar on SWE-bench at a P90 target of 60 tokens/s per user. Qwen3.8-Flash-Next on B200 reaches this upper bound with an ideal link and 1,000× faster optical matrix multiplications. 

![GPU-only and optical-offload efficiency across PCIe, NVLink-class, and ideal links](future/fig12-optical.png)

[Figure 12 in the paper](QuettaSim-arXiv.pdf#page=10)

## Validation

[Compare measured and predicted throughput at 96 and 192 sessions](../index.html#load-title).

**96-GPU cluster.** Eight runs covered four layouts at 96 and 192 concurrent sessions on 12 eight-GPU RTX PRO 6000 nodes connected over RoCE. Output throughput MAPE was 5.0%.

**Heterogeneous deployments.** The 26 runs paired 4 H200s with 8 RTX PRO 6000s, 4 B200s with 8 H200s, and 4 H200s with 8 AMD MI300Xs. Each pairing served Qwen3.8-Flash-Next (FP8) on SWE-bench Lite in both directions. Both stages ran on real GPUs in separate clusters, with a modeled 400 Gb/s RoCE KV handoff. Output throughput MAPE was 18.3%.

Across 697 homogeneous and heterogeneous runs, QuettaSim predicts output throughput with a mean absolute percentage error of **17%**. Figure 6 compares serving predictions with measurements from a single GPU to a 96-GPU cluster.

![Figure 6. Serving latency and throughput prediction errors by cluster size, deployment type, and device.](fig6-validation.svg)

Blue bars show the profiled QuettaSim model and red bars show the plain roofline baseline. Hatched bars report throughput error. Lower is better. Labels give the full error for bars clipped above 100%. The CS-3 experiment covers the MoE layer of one transformer block.

## Authors

Haoran Wu<sup>*†‡</sup>, Can Xiao<sup>*†§</sup>, Hanzhang Shen<sup>¶</sup>, Keran Zheng<sup>§</sup>, Youhe Jiang<sup>‡</sup>, Zeyu Cao<sup>†‡</sup>, Kevin Wong<sup>†§</sup>, Cheuk Hang Lau<sup>†§</sup>, Zhiwen Mo<sup>§</sup>, Yu Gao<sup>◇</sup>, Songqi Wang<sup>○</sup>, Jiayi Nie<sup>‡</sup>, Jianyi Cheng<sup>◇</sup>, Robert Mullins<sup>‡</sup>, Ilia Shumailov<sup>△</sup>, Aaron Zhao<sup>§</sup>

- † QuettaFlop AI
- ‡ University of Cambridge
- § Imperial College London
- ◇ University of Edinburgh
- ¶ University of Illinois Urbana-Champaign
- ○ The University of Hong Kong
- △ University of Oxford

*Haoran Wu and Can Xiao contributed equally.*

FROM ubuntu:24.04

RUN apt-get update && \
    apt-get install -y --no-install-recommends g++ coreutils && \
    rm -rf /var/lib/apt/lists/*

RUN useradd -m -u 10001 judge

WORKDIR /workspace

USER judge

CMD ["/bin/bash"]
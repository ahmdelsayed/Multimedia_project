# Hardened base-image scaffold for a future isolated compiler worker.
# This image is NOT connected to FastAPI and does NOT make Compiler Online active.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /workspace

# The worker runs as an unprivileged user. Runtime restrictions are applied
# by docker-compose.yml (read-only root FS, no network, dropped capabilities,
# resource limits, and bounded tmpfs). A real orchestration layer is still needed.
USER 65532:65532
ENTRYPOINT ["python", "-I", "-B"]
CMD ["-c", "print('Compiler worker base image scaffold; no student code is connected.')"]

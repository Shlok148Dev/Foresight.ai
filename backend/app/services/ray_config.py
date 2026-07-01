import logging
import os

import ray

logger = logging.getLogger("foresight.ray")


def init_ray() -> bool:
    """
    Initializes Ray for distributed task execution.
    If Ray is already initialized, returns True.
    If Ray fails to initialize, logs a warning and returns False (enabling fallback).
    """
    if ray.is_initialized():
        return True

    # Check environment variable for Ray cluster address (e.g. for multi-node K8s)
    ray_address = os.getenv("RAY_ADDRESS")

    # Check if Ray is disabled
    if os.getenv("RAY_DISABLED", "false").lower() in ("true", "1", "yes"):
        logger.warning(
            "Ray is explicitly disabled via env var. Falling back to in-process execution."
        )
        return False

    backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
    runtime_env = {"env_vars": {"PYTHONPATH": backend_dir, "KMP_DUPLICATE_LIB_OK": "TRUE"}}

    try:
        if ray_address:
            logger.info(f"Initializing Ray connection to cluster at: {ray_address}")
            ray.init(address=ray_address, ignore_reinit_error=True, runtime_env=runtime_env)
        else:
            # Local dev setup with cpu limits to prevent resource thrashing
            cpu_count = os.cpu_count() or 1
            num_cpus = max(1, cpu_count // 2)
            logger.info(f"Initializing local Ray cluster with num_cpus={num_cpus}")
            ray.init(
                num_cpus=num_cpus,
                ignore_reinit_error=True,
                logging_level=logging.WARNING,
                runtime_env=runtime_env,
            )

        logger.info("Ray initialized successfully.")
        return True
    except Exception as e:
        logger.warning(
            f"Failed to initialize Ray cluster: {e}. Falling back to in-process execution."
        )
        return False


def shutdown_ray():
    """Shutdown Ray cluster connections if active."""
    if ray.is_initialized():
        ray.shutdown()
        logger.info("Ray cluster connection shut down.")

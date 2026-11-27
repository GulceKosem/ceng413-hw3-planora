# Answers

## 1. What is the difference between a readiness and a liveness probe?

A readiness probe checks if a container is ready to handle incoming requests. If the check fails, Kubernetes stops routing normal Service traffic to the Pod without restarting the container.

A liveness probe checks if the container is still working properly. If the check fails several times, Kubernetes restarts the container.

In my application, the readiness probe checks the Redis connection, while the liveness probe only checks whether the Express server is running and responding. This prevents unnecessary container restarts when Redis is temporarily unavailable.

## 2. Why is a Secret not the same as encryption?

A Kubernetes Secret allows us to store sensitive information, such as passwords, separately from application code and container images.

However, Secret values are Base64-encoded, which is a way of representing data rather than encrypting it. By default, Secrets are stored unencrypted in etcd unless encryption at rest is configured.

Therefore, additional security measures, such as encryption at rest and RBAC, are needed to protect sensitive information and restrict access to Secrets.

## 3. What happens when a container crosses its memory limit?

When a container exceeds its assigned memory limit, the Linux kernel may terminate a process in the container using the Out-of-Memory (OOM) killer.

If the container is terminated, Kubernetes may report the reason as `OOMKilled`. Since Deployments use the `Always` restart policy, the container is restarted.

In my deployment, the Planora container has a memory limit of `256Mi`.


## AI Assistant Usage

I used ChatGPT to improve my understanding of Kubernetes, get guidance during the configuration process, and troubleshoot deployment issues. I also received assistance with drafting and reviewing my documentation and written answers, while performing the deployment and testing myself.
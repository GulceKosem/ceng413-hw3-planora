
# CENG413 HW-3 – Planora Kubernetes Deployment

Planora is a study planning application developed using Node.js, Express.js and Redis. In this homework, the application previously developed in HW-1 and HW-2 was deployed and tested on Kubernetes using Killercoda.

## 1. How to Apply

The following pinned container images are used:

- Planora: `gulceksm/planora:3.0.0`
- Redis: `redis:7.4.2-alpine`

The Kubernetes manifests are located in the `k8s/` directory.

First, check whether the Kubernetes nodes are ready:

```bash
kubectl get nodes
```

Transfer the YAML files to the Kubernetes environment and
navigate to the directory containing them.


### Secret Configuration

The submission ZIP includes a Secret file containing a demonstration
password for testing purposes.

For security reasons, `secret.yaml` is excluded from Git.
If the project is cloned from GitHub, create the Secret
before applying the Kubernetes manifests:

```bash
read -rs -p "Enter Redis password: " REDIS_PASSWORD
echo
kubectl create secret generic planora-secret \
  --from-literal=REDIS_PASSWORD="$REDIS_PASSWORD"
unset REDIS_PASSWORD
```

The password is not stored in Git or included in the container image.


Validate the YAML files before deployment:

```bash
kubectl apply --dry-run=client -f .
```

Apply the Kubernetes manifests:

```bash
kubectl apply -f .
```

Monitor the Pod initialization process:

```bash
kubectl get pods -w
```

Both Planora and Redis should reach the `1/1 Running` state.

## 2. How to Check

Check the status of the Kubernetes resources:

```bash
kubectl get pods
kubectl get deployments
kubectl get services
```

Inspect the Planora Pod configuration:

```bash
kubectl describe pod -l app=planora
```

This command displays the container image, resource requests
and limits, health probes, ConfigMap and Secret references,
Pod conditions and events.

Check the application logs:

```bash
kubectl logs deployment/planora
```

Get the Planora Service IP address:

```bash
APP_IP=$(kubectl get svc planora -o jsonpath='{.spec.clusterIP}')
```

### Liveness Test

```bash
curl -i --max-time 5 http://$APP_IP:8080/health
```

### Readiness Test

```bash
curl -i --max-time 5 http://$APP_IP:8080/health/ready
```

Both endpoints should return HTTP 200 OK when the
application and Redis connection are healthy.

## 3. What I Observed

The client-side dry-run validation was successful.
All six Kubernetes resources were created successfully:

- Two Deployments
- Two Services
- One ConfigMap
- One Secret

Both Planora and Redis Pods reached the `1/1 Running` state
with zero container restarts.

| Test | Observed Result |
|---|---|
| YAML validation | Successful |
| Planora Pod | 1/1 Running |
| Redis Pod | 1/1 Running |
| Deployments | 1/1 Available |
| Liveness probe | HTTP 200 OK |
| Readiness probe | HTTP 200 OK |
| Redis connection | Connected |
| Container restarts | 0 |

During startup, temporary Redis connection errors
(EHOSTUNREACH) were observed. The readiness probe initially
returned HTTP 503 because the Redis connection had not
yet been established.

The application automatically retried the connection.
After connecting to Redis, the Planora Pod became ready
without requiring a container restart.

Both health endpoints subsequently returned HTTP 200 OK.

This demonstrates that the readiness probe prevents an
unready Pod from receiving normal Service traffic, while
the liveness probe allows the running application to
continue operating.

Redis uses an emptyDir volume with AOF persistence.
Data is preserved across container restarts within the
same Pod but is lost when the Pod is deleted.

## 4. Bonus: Readiness Failure Experiment

To simulate a missing readiness endpoint, the readiness
probe path was temporarily changed from `/health/ready`
to `/health/not-exist`.

```bash
kubectl patch deployment planora --type=json -p='[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/path","value":"/health/not-exist"}]'
```

The following behavior was observed:

- Kubernetes created a new Planora Pod.
- The readiness probe returned HTTP 404.
- The new Pod remained in the `0/1 Running` state.
- The container restart count remained zero.
- Thirteen readiness probe failures were observed.
- The existing healthy Pod continued running during
  the rolling update.

This demonstrates that a readiness probe failure does
not automatically restart a running container. Instead,
the affected Pod is excluded from normal Service traffic.

The original readiness endpoint was restored:

```bash
kubectl patch deployment planora --type=json -p='[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/path","value":"/health/ready"}]'
```

The deployment was verified using:

```bash
kubectl rollout status deployment/planora --timeout=120s
kubectl get pods
```

The deployment was successfully restored. Both Planora
and Redis returned to the `1/1 Running` state with zero
container restarts.


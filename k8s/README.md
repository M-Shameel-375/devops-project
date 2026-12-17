# Local Kubernetes deployment

These manifests target the `k3d-skillverse` context and the Traefik ingress already in that cluster. They do not contain credentials.

## 1. Prepare the image

The initial Deployment uses `ghcr.io/m-shameel-375/devops-project:latest`; later workflow deployments use the short commit SHA tag. Make the GHCR package public if the cluster should pull it without registry credentials. If it stays private, configure an `imagePullSecret` and reference it from the Deployment.

## 2. Create the Kubernetes Secret

Create a local `.env.k8s` file containing only the runtime `KEY=value` settings the application needs. At minimum, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; add the server-side keys for features you enable, such as `SUPABASE_SERVICE_ROLE_KEY`, `UPLOADTHING_TOKEN`, `RESEND_API_KEY`, `CRON_SECRET`, JaaS keys, and AI provider keys. Keep private-key values on one line with newline characters written as `\n`.

The repository ignores `.env*` files. Do not commit `.env.k8s` or paste secret values into chat or logs. The current `.env.local` is not a plain `KEY=value` env file, so do not pass it directly to `kubectl --from-env-file`.

From the repository root, create or update the Secret:

```powershell
kubectl create secret generic skillverse-secrets --from-env-file=.env.k8s --dry-run=client -o yaml | kubectl apply -f -
```

## 3. Apply and verify

Apply only Kubernetes manifests; the GitHub Actions deploy job is in `.github/workflows/cicd.yml`, not in this directory.

```powershell
kubectl apply -f k8s/
kubectl rollout status deployment/skillverse --timeout=180s
kubectl get pods -l app=skillverse
Invoke-RestMethod http://localhost:8080/api/health
```

The local k3d cluster maps host port `8080` to Traefik's HTTP port. Both pods should become `1/1 Running`, and the health endpoint should return `status: ok`. If a pod does not start, inspect it with `kubectl describe pod <pod-name>` and `kubectl logs <pod-name>`.

## 4. Enable automated deployment

Register a Windows x64 self-hosted GitHub Actions runner for this repository on the same Windows account that has the `k3d-skillverse` kubeconfig. Start the runner interactively and keep it online. The deploy job is limited to pushes to `main`, checks that Kubernetes context, updates the Deployment to the pushed short-SHA image, and waits for rollout completion. Do not run deployment jobs from untrusted pull requests on this self-hosted runner.

When the local runner is offline, CI, image build, scan, and push can still run, but the deploy job will wait for a matching runner.

import os
import yaml

def validate_yamls():
    k8s_dir = os.path.abspath(os.path.join(os.path.dirname(__file__)))
    yaml_files = [f for f in os.listdir(k8s_dir) if f.endswith(".yaml")]
    
    print(f"Validating {len(yaml_files)} Kubernetes manifests in {k8s_dir}...")
    
    success = True
    for yf in yaml_files:
        path = os.path.join(k8s_dir, yf)
        try:
            with open(path, "r", encoding="utf-8") as f:
                docs = list(yaml.safe_load_all(f))
                print(f"  [PASS] {yf}: loaded {len(docs)} document(s) successfully.")
        except Exception as e:
            print(f"  [FAIL] {yf}: failed to load: {e}")
            success = False
            
    if success:
        print("\nAll YAML files parsed successfully!")
    else:
        print("\nSome YAML files failed parsing!")
        exit(1)

if __name__ == "__main__":
    validate_yamls()

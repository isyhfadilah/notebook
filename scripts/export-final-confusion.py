# Jalankan dalam Colab setelah sel yang membuat final_preds.
import json
from sklearn.metrics import confusion_matrix, accuracy_score, f1_score

if 'final_preds' not in globals() or 'y_test' not in globals():
    raise RuntimeError('Variabel final_preds/y_test belum tersedia. Jalankan notebook sampai evaluasi akhir terlebih dahulu.')

export = {'labels': list(LABELS), 'n_test': len(y_test), 'models': {}}
for name, pred in final_preds.items():
    cm = confusion_matrix(y_test, pred, labels=LABELS)
    export['models'][name] = {
        'matrix': cm.tolist(),
        'accuracy': float(accuracy_score(y_test, pred)),
        'macro_f1': float(f1_score(y_test, pred, average='macro', zero_division=0))
    }
    print(name)
    print(cm)

with open('confusion_matrices_final.json', 'w', encoding='utf-8') as f:
    json.dump(export, f, ensure_ascii=False, indent=2)
print('Tersimpan: confusion_matrices_final.json')
try:
    from google.colab import files
    files.download('confusion_matrices_final.json')
except ImportError:
    print('Ambil file JSON dari folder kerja notebook.')

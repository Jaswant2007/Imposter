#include "bst.h"

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_CATEGORIES 64

typedef struct {
    char name[MAX_CAT_LEN];
    int count;
} CategoryStat;

static void print_json_escaped(const char *s) {
    putchar('"');
    for (; *s; s++) {
        if (*s == '"' || *s == '\\') {
            putchar('\\');
            putchar(*s);
        } else if (*s == '\n') {
            fputs("\\n", stdout);
        } else if (*s == '\r') {
            fputs("\\r", stdout);
        } else if (*s == '\t') {
            fputs("\\t", stdout);
        } else {
            putchar(*s);
        }
    }
    putchar('"');
}

static void collect_categories(const BSTNode *node, CategoryStat *stats, int *num_cats) {
    if (!node) return;
    collect_categories(node->left, stats, num_cats);

    int found = 0;
    for (int i = 0; i < *num_cats; i++) {
        if (strcmp(stats[i].name, node->category) == 0) {
            stats[i].count++;
            found = 1;
            break;
        }
    }
    if (!found && *num_cats < MAX_CATEGORIES) {
        strncpy(stats[*num_cats].name, node->category, MAX_CAT_LEN - 1);
        stats[*num_cats].name[MAX_CAT_LEN - 1] = '\0';
        stats[*num_cats].count = 1;
        (*num_cats)++;
    }

    collect_categories(node->right, stats, num_cats);
}

static void print_usage(const char *prog) {
    fprintf(stderr, "Usage: %s [--words <path>] [--categories | --count | --select <k> | --stats] [--category <name>]\n", prog);
}

int main(int argc, char **argv) {
    const char *words_path = "data/words.txt";
    const char *category = NULL;
    const char *mode = NULL;
    int select_k = -1;

    for (int i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--words") == 0 && i + 1 < argc) {
            words_path = argv[++i];
        } else if (strcmp(argv[i], "--category") == 0 && i + 1 < argc) {
            category = argv[++i];
        } else if (strcmp(argv[i], "--categories") == 0) {
            mode = "categories";
        } else if (strcmp(argv[i], "--count") == 0) {
            mode = "count";
        } else if (strcmp(argv[i], "--stats") == 0) {
            mode = "stats";
        } else if (strcmp(argv[i], "--select") == 0 && i + 1 < argc) {
            mode = "select";
            char *endptr = NULL;
            long val = strtol(argv[++i], &endptr, 10);
            if (endptr == argv[i] || *endptr != '\0' || val < 0) {
                fprintf(stdout, "{\"error\":\"Invalid index for --select\"}\n");
                return 1;
            }
            select_k = (int)val;
        } else {
            print_usage(argv[0]);
            return 1;
        }
    }

    if (!mode) {
        print_usage(argv[0]);
        return 1;
    }

    int loaded = 0;
    BSTNode *root = bst_load_file(words_path, &loaded);
    if (!root) {
        fprintf(stdout, "{\"error\":\"Failed to load word bank into BST\"}\n");
        return 1;
    }

    BSTNode *active = root;
    BSTNode *filtered = NULL;
    if (category && category[0] != '\0' && strcmp(category, "All") != 0) {
        filtered = bst_filter_category(root, category);
        active = filtered;
    }

    int exit_code = 0;
    if (strcmp(mode, "categories") == 0) {
        CategoryStat stats[MAX_CATEGORIES];
        int num_cats = 0;
        collect_categories(root, stats, &num_cats);
        printf("{\"total\":%d,\"categories\":[", bst_count(root));
        for (int i = 0; i < num_cats; i++) {
            if (i > 0) putchar(',');
            printf("{\"name\":");
            print_json_escaped(stats[i].name);
            printf(",\"count\":%d}", stats[i].count);
        }
        printf("]}\n");
    } else if (strcmp(mode, "count") == 0) {
        printf("{\"count\":%d}\n", bst_count(active));
    } else if (strcmp(mode, "stats") == 0) {
        printf("{\"count\":%d,\"height\":%d,\"rootKey\":%d}\n",
               bst_count(active), bst_height(active), active ? active->key : -1);
    } else if (strcmp(mode, "select") == 0) {
        int total = bst_count(active);
        if (total == 0) {
            printf("{\"error\":\"No words available in BST for selection\"}\n");
            exit_code = 1;
        } else if (select_k < 0 || select_k >= total) {
            printf("{\"error\":\"Selection index out of bounds\"}\n");
            exit_code = 1;
        } else {
            const BSTNode *chosen = bst_select_kth(active, select_k);
            if (!chosen) {
                printf("{\"error\":\"BST selection failed\"}\n");
                exit_code = 1;
            } else {
                printf("{\"key\":%d,\"category\":", chosen->key);
                print_json_escaped(chosen->category);
                printf(",\"word\":");
                print_json_escaped(chosen->word);
                printf(",\"hint\":");
                print_json_escaped(chosen->hint);
                printf(",\"poolSize\":%d}\n", total);
            }
        }
    }

    if (filtered) bst_free(filtered);
    bst_free(root);
    return exit_code;
}

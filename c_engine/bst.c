#include "bst.h"

#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void safe_copy(char *dst, const char *src, size_t max_len) {
    if (!dst || max_len == 0) return;
    if (!src) {
        dst[0] = '\0';
        return;
    }
    strncpy(dst, src, max_len - 1);
    dst[max_len - 1] = '\0';
}

static int str_eq_ci(const char *a, const char *b) {
    if (!a || !b) return 0;
    while (*a && *b) {
        if (tolower((unsigned char)*a) != tolower((unsigned char)*b)) {
            return 0;
        }
        a++;
        b++;
    }
    return *a == '\0' && *b == '\0';
}

static void update_size(BSTNode *node) {
    if (!node) return;
    int left_sz = node->left ? node->left->size : 0;
    int right_sz = node->right ? node->right->size : 0;
    node->size = 1 + left_sz + right_sz;
}

BSTNode *bst_create_node(int key, const char *category, const char *word, const char *hint) {
    BSTNode *node = (BSTNode *)malloc(sizeof(BSTNode));
    if (!node) return NULL;
    node->key = key;
    safe_copy(node->category, category, MAX_CAT_LEN);
    safe_copy(node->word, word, MAX_WORD_LEN);
    safe_copy(node->hint, hint, MAX_HINT_LEN);
    node->size = 1;
    node->left = NULL;
    node->right = NULL;
    return node;
}

BSTNode *bst_insert(BSTNode *root, int key, const char *category, const char *word, const char *hint, int *inserted) {
    if (!root) {
        if (inserted) *inserted = 1;
        return bst_create_node(key, category, word, hint);
    }

    if (key < root->key) {
        root->left = bst_insert(root->left, key, category, word, hint, inserted);
    } else if (key > root->key) {
        root->right = bst_insert(root->right, key, category, word, hint, inserted);
    } else {
        /* Duplicate key: update payload in-place without duplicating node */
        safe_copy(root->category, category, MAX_CAT_LEN);
        safe_copy(root->word, word, MAX_WORD_LEN);
        safe_copy(root->hint, hint, MAX_HINT_LEN);
        if (inserted) *inserted = 0;
    }

    update_size(root);
    return root;
}

const BSTNode *bst_search(const BSTNode *root, int key) {
    const BSTNode *cur = root;
    while (cur) {
        if (key < cur->key) {
            cur = cur->left;
        } else if (key > cur->key) {
            cur = cur->right;
        } else {
            return cur;
        }
    }
    return NULL;
}

static BSTNode *find_min(BSTNode *node) {
    while (node && node->left) {
        node = node->left;
    }
    return node;
}

BSTNode *bst_delete(BSTNode *root, int key, int *deleted) {
    if (!root) {
        if (deleted) *deleted = 0;
        return NULL;
    }

    if (key < root->key) {
        root->left = bst_delete(root->left, key, deleted);
    } else if (key > root->key) {
        root->right = bst_delete(root->right, key, deleted);
    } else {
        if (deleted) *deleted = 1;
        if (!root->left) {
            BSTNode *right = root->right;
            free(root);
            return right;
        } else if (!root->right) {
            BSTNode *left = root->left;
            free(root);
            return left;
        } else {
            BSTNode *succ = find_min(root->right);
            root->key = succ->key;
            safe_copy(root->category, succ->category, MAX_CAT_LEN);
            safe_copy(root->word, succ->word, MAX_WORD_LEN);
            safe_copy(root->hint, succ->hint, MAX_HINT_LEN);
            int dummy = 0;
            root->right = bst_delete(root->right, succ->key, &dummy);
        }
    }

    update_size(root);
    return root;
}

void bst_free(BSTNode *root) {
    if (!root) return;
    bst_free(root->left);
    bst_free(root->right);
    free(root);
}

int bst_count(const BSTNode *root) {
    return root ? root->size : 0;
}

int bst_height(const BSTNode *root) {
    if (!root) return 0;
    int lh = bst_height(root->left);
    int rh = bst_height(root->right);
    return 1 + (lh > rh ? lh : rh);
}

const BSTNode *bst_select_kth(const BSTNode *root, int k) {
    if (!root || k < 0 || k >= root->size) {
        return NULL;
    }
    int left_sz = root->left ? root->left->size : 0;
    if (k < left_sz) {
        return bst_select_kth(root->left, k);
    } else if (k == left_sz) {
        return root;
    } else {
        return bst_select_kth(root->right, k - left_sz - 1);
    }
}

static void trim_trailing(char *s) {
    size_t len = strlen(s);
    while (len > 0 && (s[len - 1] == '\n' || s[len - 1] == '\r' || s[len - 1] == ' ' || s[len - 1] == '\t')) {
        s[--len] = '\0';
    }
}

BSTNode *bst_load_file(const char *filepath, int *loaded_count) {
    if (loaded_count) *loaded_count = 0;
    FILE *fp = fopen(filepath, "r");
    if (!fp) return NULL;

    BSTNode *root = NULL;
    char line[320];
    int count = 0;

    while (fgets(line, sizeof(line), fp)) {
        trim_trailing(line);
        if (line[0] == '\0' || line[0] == '#') continue;

        char *sep1 = strchr(line, '|');
        if (!sep1) continue;
        *sep1 = '\0';
        char *cat = sep1 + 1;

        char *sep2 = strchr(cat, '|');
        if (!sep2) continue;
        *sep2 = '\0';
        char *word = sep2 + 1;

        char *hint = "";
        char *sep3 = strchr(word, '|');
        if (sep3) {
            *sep3 = '\0';
            hint = sep3 + 1;
        }

        char *endptr = NULL;
        long key_val = strtol(line, &endptr, 10);
        if (endptr == line || *endptr != '\0') continue;
        if (cat[0] == '\0' || word[0] == '\0') continue;

        int inserted = 0;
        root = bst_insert(root, (int)key_val, cat, word, hint, &inserted);
        if (inserted) count++;
    }

    fclose(fp);
    if (loaded_count) *loaded_count = count;
    return root;
}

static void filter_collect(const BSTNode *node, const char *category, BSTNode **filtered) {
    if (!node) return;
    if (str_eq_ci(node->category, category)) {
        *filtered = bst_insert(*filtered, node->key, node->category, node->word, node->hint, NULL);
    }
    filter_collect(node->left, category, filtered);
    filter_collect(node->right, category, filtered);
}

BSTNode *bst_filter_category(const BSTNode *root, const char *category) {
    if (!root || !category || category[0] == '\0') return NULL;
    BSTNode *filtered = NULL;
    filter_collect(root, category, &filtered);
    return filtered;
}

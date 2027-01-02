#ifndef BST_H
#define BST_H

#include <stddef.h>

#define MAX_WORD_LEN 64
#define MAX_CAT_LEN 32
#define MAX_HINT_LEN 64

typedef struct BSTNode {
    int key;
    char category[MAX_CAT_LEN];
    char word[MAX_WORD_LEN];
    char hint[MAX_HINT_LEN];
    int size; /* Subtree node count for O(h) order-statistic selection */
    struct BSTNode *left;
    struct BSTNode *right;
} BSTNode;

/* Core BST operations */
BSTNode *bst_create_node(int key, const char *category, const char *word, const char *hint);
BSTNode *bst_insert(BSTNode *root, int key, const char *category, const char *word, const char *hint, int *inserted);
const BSTNode *bst_search(const BSTNode *root, int key);
BSTNode *bst_delete(BSTNode *root, int key, int *deleted);
void bst_free(BSTNode *root);

/* Metrics & selection */
int bst_count(const BSTNode *root);
int bst_height(const BSTNode *root);
const BSTNode *bst_select_kth(const BSTNode *root, int k);

/* File loading & category filtering */
BSTNode *bst_load_file(const char *filepath, int *loaded_count);
BSTNode *bst_filter_category(const BSTNode *root, const char *category);

#endif /* BST_H */

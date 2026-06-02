/**
 * todo-tree.js
 * 
 * Implementación de funciones para una lista de tareas (To-Do List) jerárquica
 * persistida en localStorage.
 * 
 * Estructura de la Entidad Item:
 * {
 *   id: string,               // Identificador único (ej. UUID, timestamp)
 *   name: string,             // Nombre de la tarea o carpeta
 *   type: 'task' | 'folder',  // Tipo de item
 *   completed: boolean,       // Solo para type 'task' (indica si está completada)
 *   items: Array<Item>        // Solo para type 'folder' (lista de sub-items)
 * }
 */

// Clave para guardar el árbol en localStorage
const STORAGE_KEY = 'todo_tree';

/**
 * Obtiene el árbol completo desde localStorage.
 * Retorna un arreglo vacío [] si no hay datos guardados o si hay algún error.
 * 
 * @returns {Array} Arreglo de Items del nivel raíz.
 */
function getTree() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (!data) {
            return [];
        }
        const tree = JSON.parse(data);
        return Array.isArray(tree) ? tree : [];
    } catch (error) {
        console.error('Error al leer el árbol desde localStorage:', error);
        return [];
    }
}

/**
 * Guarda el árbol provisto en localStorage.
 * 
 * @param {Array} tree - Arreglo de Items del nivel raíz.
 */
function saveTree(tree) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tree));
    } catch (error) {
        console.error('Error al guardar el árbol en localStorage:', error);
    }
}

/**
 * Busca de forma recursiva una carpeta con el parentId indicado dentro de un arreglo de items.
 * 
 * @param {Array} items - Arreglo de Items donde buscar.
 * @param {string} parentId - ID de la carpeta destino.
 * @returns {Object|null} El objeto carpeta encontrado, o null si no se encuentra.
 */
function findFolderRecursive(items, parentId) {
    for (const item of items) {
        if (item.id === parentId && item.type === 'folder') {
            return item;
        }
        if (item.type === 'folder' && Array.isArray(item.items)) {
            const found = findFolderRecursive(item.items, parentId);
            if (found) {
                return found;
            }
        }
    }
    return null;
}

/**
 * Agrega un nuevo elemento (tarea o carpeta) al árbol.
 * 
 * @param {string|null} parentId - ID de la carpeta contenedora. Si es null o 'root', se agrega a la raíz.
 * @param {Object} newItem - Objeto Item que se desea agregar.
 * @returns {boolean} true si se agregó correctamente, false si no se encontró la carpeta padre.
 */
function addItem(parentId, newItem) {
    // Validar el formato mínimo del nuevo item
    if (!newItem || !newItem.id || !newItem.name || !newItem.type) {
        console.error('El item provisto no es válido. Debe contener id, name y type.');
        return false;
    }

    // Inicializar propiedades según el tipo si no están presentes
    if (newItem.type === 'folder') {
        newItem.items = newItem.items || [];
    } else if (newItem.type === 'task') {
        newItem.completed = typeof newItem.completed === 'boolean' ? newItem.completed : false;
    }

    const tree = getTree();

    // Caso A: Agregar al nivel raíz
    if (parentId === null || parentId === undefined || parentId === 'root' || parentId === '') {
        tree.push(newItem);
        saveTree(tree);
        return true;
    }

    // Caso B: Buscar carpeta padre recursivamente
    const parentFolder = findFolderRecursive(tree, parentId);
    if (parentFolder) {
        parentFolder.items = parentFolder.items || [];
        parentFolder.items.push(newItem);
        saveTree(tree);
        return true;
    }

    console.warn(`No se encontró la carpeta padre con ID "${parentId}".`);
    return false;
}

/**
 * Elimina un elemento (tarea o carpeta) del árbol recursivamente por su ID.
 * 
 * @param {string} itemId - ID del item a eliminar.
 * @returns {boolean} true si el elemento fue encontrado y eliminado, false en caso contrario.
 */
function deleteItem(itemId) {
    if (!itemId) {
        console.error('Se requiere un itemId válido para eliminar.');
        return false;
    }

    const tree = getTree();
    let itemDeleted = false;

    /**
     * Función recursiva interna para remover el elemento del arreglo.
     * Modifica el arreglo in-place si encuentra el ID.
     * 
     * @param {Array} list - Lista de items a recorrer.
     * @returns {boolean} true si eliminó el elemento en esta rama.
     */
    function removeRecursive(list) {
        for (let i = 0; i < list.length; i++) {
            if (list[i].id === itemId) {
                list.splice(i, 1);
                return true;
            }
            if (list[i].type === 'folder' && Array.isArray(list[i].items)) {
                const deleted = removeRecursive(list[i].items);
                if (deleted) {
                    return true;
                }
            }
        }
        return false;
    }

    itemDeleted = removeRecursive(tree);

    if (itemDeleted) {
        saveTree(tree);
        return true;
    }

    console.warn(`No se pudo eliminar: no se encontró el item con ID "${itemId}".`);
    return false;
}

// Hacer las funciones accesibles globalmente
window.TodoTreeManager = {
    getTree,
    saveTree,
    addItem,
    deleteItem
};
